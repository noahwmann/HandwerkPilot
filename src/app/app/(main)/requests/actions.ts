"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCompany } from "@/lib/auth";
import { errorMessage, str, type ActionState } from "@/lib/action-state";
import { addDays, todayIso } from "@/lib/offers";
import { AI_LIMITS, getAnalyzer } from "@/ai";
import { AnalyzerError } from "@/ai/analyzer";
import { guardAnalysis, type ReviewModel } from "@/ai/guard";
import { PROMPT_VERSION } from "@/ai/prompts/analyze-request";
import { TASK_AREA, TASK_LABELS } from "@/trades/painting";

export interface AnalyzeState extends ActionState {
  failedRequestId?: string;
}

export async function analyzeRequest(_: AnalyzeState, form: FormData): Promise<AnalyzeState> {
  const { supabase } = await requireCompany();
  const text = str(form, "text");
  if (text.length < 10) return { fieldErrors: { text: "Bitte den Anfragetext einfügen." } };
  if (text.length > AI_LIMITS.maxInputChars) {
    return { fieldErrors: { text: `Der Text ist zu lang (höchstens ${AI_LIMITS.maxInputChars} Zeichen).` } };
  }

  await supabase.rpc("purge_expired_ai_requests");
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await supabase.from("ai_requests").select("id", { count: "exact", head: true }).gte("created_at", since);
  if ((count ?? 0) >= AI_LIMITS.perHour) {
    return { error: `Ratenlimit erreicht (${AI_LIMITS.perHour} Analysen pro Stunde). Du kannst das Angebot manuell erfassen.` };
  }

  const started = Date.now();
  let review: ReviewModel | null = null;
  let model: string | null = null;
  let usage: { input_tokens: number; output_tokens: number } | null = null;
  let failure: string | null = null;
  try {
    const analyzer = getAnalyzer();
    // Ungültige Antwort: genau ein neuer Versuch, danach manuelle Erfassung
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const res = await analyzer.analyze(text, { signal: AbortSignal.timeout(AI_LIMITS.timeoutMs) });
        review = guardAnalysis(res.analysis, text);
        model = res.model;
        usage = res.usage;
        break;
      } catch (e) {
        if (e instanceof AnalyzerError && e.kind === "invalid_output" && attempt === 1) continue;
        throw e;
      }
    }
  } catch (e) {
    failure = e instanceof AnalyzerError || e instanceof Error ? e.message : "Unbekannter Fehler";
  }

  const { data, error } = await supabase
    .from("ai_requests")
    .insert({
      input_text: text,
      output: review as never,
      status: review ? "succeeded" : "failed",
      error: failure,
      model,
      prompt_version: PROMPT_VERSION,
      token_usage: usage as never,
      duration_ms: Date.now() - started,
    })
    .select("id")
    .single();
  if (error) return { error: errorMessage(error) };
  if (!review) {
    return {
      error: `Die KI-Analyse ist fehlgeschlagen (${failure}). Du kannst das Angebot manuell erfassen.`,
      failedRequestId: data.id,
    };
  }
  redirect(`/app/requests/${data.id}`);
}

const selectionSchema = z.object({
  customer: z.object({
    mode: z.enum(["none", "existing", "new"]),
    existingId: z.uuid().nullable(),
    name: z.string().max(200),
    email: z.string().max(200),
    phone: z.string().max(50),
    street: z.string().max(200),
  }),
  rooms: z.array(z.object({ index: z.number().int().min(0), include: z.boolean(), length: z.boolean(), width: z.boolean(), height: z.boolean() })),
  tasks: z.array(z.object({ index: z.number().int().min(0), include: z.boolean(), serviceId: z.uuid().nullable(), roomIndexes: z.array(z.number().int().min(0)) })),
});
export type AdoptSelection = z.infer<typeof selectionSchema>;

/**
 * Übernimmt bestätigte Angaben in einen neuen Entwurf. Maße kommen aus der
 * gespeicherten, geprüften KI-Ausgabe (Herkunft „Kundenangabe“), nie vom Client.
 * Alle Positionen sind unbestätigt.
 */
export async function adoptRequest(requestId: string, selection: unknown): Promise<ActionState> {
  const { supabase, settings } = await requireCompany();
  const parsed = selectionSchema.safeParse(selection);
  if (!parsed.success) return { error: "Ungültige Auswahl" };
  const sel = parsed.data;

  const { data: req } = await supabase.from("ai_requests").select("*").eq("id", requestId).maybeSingle();
  if (!req || req.status !== "succeeded" || !req.output) return { error: "Analyse nicht gefunden oder bereits gelöscht" };
  if (req.offer_id) return { error: "Diese Anfrage wurde bereits übernommen." };
  const review = req.output as unknown as ReviewModel;

  // Kunde
  let customerId: string | null = null;
  if (sel.customer.mode === "existing" && sel.customer.existingId) {
    const { data } = await supabase.from("customers").select("id").eq("id", sel.customer.existingId).maybeSingle();
    if (!data) return { error: "Kunde nicht gefunden" };
    customerId = data.id;
  } else if (sel.customer.mode === "new") {
    if (!sel.customer.name.trim()) return { error: "Name des Kunden fehlt" };
    const email = sel.customer.email.trim() || null;
    if (email && !z.email().safeParse(email).success) return { error: "E-Mail-Adresse ungültig" };
    const { data, error } = await supabase
      .from("customers")
      .insert({ name: sel.customer.name.trim(), email, phone: sel.customer.phone.trim() || null, street: sel.customer.street.trim() || null })
      .select("id")
      .single();
    if (error) return { error: errorMessage(error) };
    customerId = data.id;
  }

  // Räume (nur bestätigte Maße, Herkunft Kundenangabe)
  const roomIds = new Map<number, string>();
  const rooms = sel.rooms
    .filter((r) => r.include && review.rooms[r.index])
    .map((r, position) => {
      const src = review.rooms[r.index];
      const id = randomUUID();
      roomIds.set(r.index, id);
      const m = (on: boolean, v: { value: string } | null) =>
        on && v ? { value: v.value, source: "customer_statement" } : { value: null, source: "missing" };
      const length = m(r.length, src.length);
      const width = m(r.width, src.width);
      const height = m(r.height, src.height);
      return {
        id, name: src.name, position,
        length: length.value, length_source: length.source,
        width: width.value, width_source: width.source,
        height: height.value, height_source: height.source,
        openings: [],
      };
    });

  // Leistungen gehören zum Betrieb (RLS)
  const serviceIds = [...new Set(sel.tasks.map((t) => t.serviceId).filter((x): x is string => !!x))];
  const { data: services } = serviceIds.length
    ? await supabase.from("services").select("*").in("id", serviceIds)
    : { data: [] };
  const serviceById = new Map((services ?? []).map((s) => [s.id, s]));

  const items: Array<Record<string, unknown>> = [];
  for (const t of sel.tasks.filter((x) => x.include && review.tasks[x.index])) {
    const task = review.tasks[t.index];
    const service = t.serviceId ? serviceById.get(t.serviceId) : undefined;
    if (t.serviceId && !service) return { error: "Leistung nicht gefunden" };
    const area = TASK_AREA[task.taskKey];
    const base = {
      service_id: service?.id ?? null,
      description: service ? `${service.name}${service.description ? `\n${service.description}` : ""}` : `${TASK_LABELS[task.taskKey]}: ${task.description}`,
      unit_price_cents: service?.net_price_cents ?? null,
      tax_rate: service?.tax_rate ?? settings.default_tax_rate,
      quantity: null,
      quantity_reason: null,
      calculation_trace: null,
    };
    const targetRooms = t.roomIndexes.map((i) => roomIds.get(i)).filter((x): x is string => !!x);
    if (area && targetRooms.length) {
      for (const roomId of targetRooms) {
        items.push({ ...base, id: randomUUID(), room_id: roomId, area_kind: area, unit: "m2", quantity_source: "calculated" });
      }
    } else {
      items.push({ ...base, id: randomUUID(), room_id: null, area_kind: null, unit: service?.unit ?? (area ? "m2" : "stk"), quantity_source: "manual" });
    }
  }
  items.forEach((it, i) => (it.position = i));

  const { data: offer, error: oErr } = await supabase
    .from("offers")
    .insert({ customer_id: customerId, title: "Angebot Malerarbeiten", valid_until: addDays(todayIso(), settings.validity_days), source_request_id: requestId })
    .select("id, updated_at")
    .single();
  if (oErr) return { error: errorMessage(oErr) };

  const { error: sErr } = await supabase.rpc("save_offer_draft", {
    p_offer_id: offer.id,
    p_expected_updated_at: offer.updated_at,
    p_payload: {
      header: { customer_id: customerId, title: "Angebot Malerarbeiten", description: "", valid_until: addDays(todayIso(), settings.validity_days), discount_percent: "0" },
      rooms,
      items,
    } as never,
  });
  if (sErr) return { error: errorMessage(sErr) };
  await supabase.from("ai_requests").update({ offer_id: offer.id }).eq("id", requestId);
  revalidatePath("/app/offers");
  redirect(`/app/offers/${offer.id}`);
}
