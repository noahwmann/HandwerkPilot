"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { errorMessage, type ActionState } from "@/lib/action-state";
import { numeric } from "@/lib/numeric";
import { evaluateOffer, type EvalInput } from "@/lib/offer-eval";
import { addDays, buildSnapshot, evaluateLoaded, loadOffer, openingRuleOf, todayIso, type OfferSnapshot } from "@/lib/offers";
import { draftPayloadSchema } from "@/lib/validation/offer";
import { parseDecimal } from "@/core/decimal";
import { assertTransition, type OfferStatus } from "@/core/offer-status";
import { renderOfferPdf } from "@/pdf/offer-document";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export async function createOffer(form: FormData): Promise<void> {
  const { supabase, settings } = await requireCompany();
  const customerId = form.get("customer_id");
  const { data, error } = await supabase
    .from("offers")
    .insert({
      customer_id: typeof customerId === "string" && customerId ? customerId : null,
      title: "Angebot Malerarbeiten",
      valid_until: addDays(todayIso(), settings.validity_days),
    })
    .select("id")
    .single();
  if (error) throw new Error(errorMessage(error));
  redirect(`/app/offers/${data.id}`);
}

export interface SaveResult extends ActionState {
  updatedAt?: string;
  conflict?: boolean;
}

function sameDec(a: string | null, b: string | null) {
  const da = parseDecimal(a);
  const db = parseDecimal(b);
  if (!da || !db) return da === db;
  return da.equals(db);
}

/**
 * Speichert den Entwurf. Der Server rechnet alle Mengen neu, verwirft
 * Bestätigungen betroffener Positionen nach Maßänderungen und schreibt
 * alles atomar (save_offer_draft, mit RLS).
 */
export async function saveDraft(offerId: string, expectedUpdatedAt: string, payload: unknown): Promise<SaveResult> {
  const { supabase, settings } = await requireCompany();
  const parsed = draftPayloadSchema.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(" · ") };
  const p = parsed.data;

  const discount = parseDecimal(p.header.discount_percent || "0");
  if (!discount || discount.isNegative() || discount.greaterThan(100)) return { error: "Rabatt muss zwischen 0 und 100 % liegen" };
  for (const r of p.rooms) {
    for (const o of r.openings) {
      const w = parseDecimal(o.width);
      const h = parseDecimal(o.height);
      if (!w || !h || !w.greaterThan(0) || !h.greaterThan(0)) return { error: `${r.name}: Öffnung braucht Breite und Höhe größer als 0` };
    }
    for (const [k, label] of [["length", "Länge"], ["width", "Breite"], ["height", "Höhe"]] as const) {
      const m = r[k];
      if (m.source === "missing" && m.value !== null) m.value = null;
      if (m.source !== "missing" && m.value === null) return { error: `${r.name}: ${label} fehlt – Herkunft „fehlt“ wählen oder Wert eintragen` };
      if (m.value !== null && !parseDecimal(m.value)!.greaterThan(0)) return { error: `${r.name}: ${label} muss größer als 0 sein` };
    }
  }
  const roomIds = new Set(p.rooms.map((r) => r.id));
  for (const i of p.items) {
    if (i.room_id && !roomIds.has(i.room_id)) return { error: `Position „${i.description}“ verweist auf einen entfernten Raum` };
    if (i.quantity_source === "calculated" && (!i.room_id || !i.area_kind)) return { error: `Position „${i.description}“: Raum und Fläche wählen` };
    if (i.quantity_source === "override" && !i.quantity_reason?.trim()) return { error: `Position „${i.description}“: Begründung für geänderte Menge fehlt` };
    if (i.quantity !== null && !parseDecimal(i.quantity)!.greaterThan(0)) return { error: `Position „${i.description}“: Menge muss größer als 0 sein` };
  }

  const before = await loadOffer(supabase, offerId);
  if (!before) return { error: "Angebot nicht gefunden" };
  if (before.offer.status !== "draft") return { error: "Angebot ist nicht im Entwurf" };

  // Server rechnet neu
  const evalInput: EvalInput = {
    rooms: p.rooms.map((r) => ({
      id: r.id, name: r.name,
      length: r.length.value, lengthSource: r.length.source, lengthConfirmed: false,
      width: r.width.value, widthSource: r.width.source, widthConfirmed: false,
      height: r.height.value, heightSource: r.height.source, heightConfirmed: false,
      openings: r.openings,
    })),
    items: p.items.map((i) => ({
      id: i.id, description: i.description, roomId: i.room_id, areaKind: i.area_kind,
      quantitySource: i.quantity_source, quantity: i.quantity, quantityReason: i.quantity_reason,
      unit: i.unit, unitPriceCents: i.unit_price_cents, taxRate: i.tax_rate, confirmed: false,
    })),
    openingRule: openingRuleOf(settings),
    smallBusiness: settings.small_business,
    discountPercent: discount.toFixed(),
    customerId: p.header.customer_id,
  };
  const evaluation = evaluateOffer(evalInput);

  // Welche Räume haben sich in den Maßen geändert?
  const oldRooms = new Map(before.rooms.map((r) => [r.id, r]));
  const changedRooms = new Set<string>();
  const openingsKey = (os: { kind: string; width: string; height: string; count: number }[]) =>
    JSON.stringify(os.map((o) => [o.kind, parseDecimal(o.width)?.toFixed(), parseDecimal(o.height)?.toFixed(), o.count]));
  const roomPayload = p.rooms.map((r, idx) => {
    const old = oldRooms.get(r.id);
    const keep = (k: "length" | "width" | "height") =>
      !!old && sameDec(old[k], r[k].value) && old[`${k}Source` as const] === r[k].source;
    const openingsChanged = !old || openingsKey(old.openings) !== openingsKey(r.openings);
    if (!old || !keep("length") || !keep("width") || !keep("height") || openingsChanged) changedRooms.add(r.id);
    return {
      id: r.id,
      name: r.name,
      position: idx,
      length: numeric(r.length.value), length_source: r.length.source, keep_length_confirmation: keep("length"),
      width: numeric(r.width.value), width_source: r.width.source, keep_width_confirmation: keep("width"),
      height: numeric(r.height.value), height_source: r.height.source, keep_height_confirmation: keep("height"),
      openings: openingsChanged ? r.openings.map((o) => ({ ...o, width: parseDecimal(o.width)!.toFixed(), height: parseDecimal(o.height)!.toFixed() })) : null,
    };
  });

  const oldItems = new Map(before.items.map((i) => [i.id, i]));
  const itemPayload = p.items.map((i, idx) => {
    const line = evaluation.lines[idx];
    const quantity = i.quantity_source === "calculated" ? line.computedQuantity : i.quantity;
    const old = oldItems.get(i.id);
    // Bestätigung bleibt nur, wenn Menge und Grundlage unverändert sind
    const keep =
      !!old &&
      old.confirmed &&
      sameDec(old.quantity, quantity) &&
      old.quantitySource === i.quantity_source &&
      old.roomId === i.room_id &&
      old.areaKind === i.area_kind &&
      !(i.room_id && changedRooms.has(i.room_id) && i.quantity_source !== "manual");
    return {
      id: i.id,
      service_id: i.service_id,
      room_id: i.room_id,
      area_kind: i.area_kind,
      description: i.description,
      quantity,
      unit: i.unit,
      unit_price_cents: i.unit_price_cents,
      tax_rate: i.tax_rate,
      quantity_source: i.quantity_source,
      quantity_reason: i.quantity_source === "override" ? i.quantity_reason : null,
      calculation_trace: line.trace,
      position: idx,
      keep_confirmation: keep,
    };
  });

  const { data, error } = await supabase.rpc("save_offer_draft", {
    p_offer_id: offerId,
    p_expected_updated_at: expectedUpdatedAt,
    p_payload: {
      header: {
        customer_id: p.header.customer_id,
        title: p.header.title,
        description: p.header.description,
        valid_until: p.header.valid_until,
        discount_percent: discount.toFixed(),
      },
      rooms: roomPayload,
      items: itemPayload,
    },
  });
  if (error) {
    return { error: errorMessage(error).replace(/^KONFLIKT: /, ""), conflict: error.message.startsWith("KONFLIKT") };
  }
  revalidatePath(`/app/offers/${offerId}`);
  return { ok: true, updatedAt: data as string, message: "Gespeichert" };
}

/** Bestätigt die aktuelle (serverseitig berechnete) Menge einer Position. */
export async function confirmItem(offerId: string, itemId: string): Promise<ActionState> {
  const { supabase, settings } = await requireCompany();
  const loaded = await loadOffer(supabase, offerId);
  if (!loaded || loaded.offer.status !== "draft") return { error: "Angebot ist nicht im Entwurf" };
  const idx = loaded.items.findIndex((i) => i.id === itemId);
  if (idx < 0) return { error: "Position nicht gefunden" };
  const evaluation = evaluateLoaded(loaded, settings);
  const line = evaluation.lines[idx];
  const qtyIssues = line.issues.filter((x) => !x.startsWith("Menge hat sich geändert"));
  if (qtyIssues.length || !line.quantity) return { error: `Menge kann nicht bestätigt werden: ${qtyIssues.join(", ") || "Menge fehlt"}` };

  const { error } = await supabase
    .from("offer_items")
    .update({ confirmed_at: new Date().toISOString(), quantity: numeric(line.quantity) })
    .eq("id", itemId);
  if (error) return { error: errorMessage(error) };
  revalidatePath(`/app/offers/${offerId}`);
  return { ok: true };
}

export async function unconfirmItem(offerId: string, itemId: string): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const { error } = await supabase.from("offer_items").update({ confirmed_at: null }).eq("id", itemId).eq("offer_id", offerId);
  if (error) return { error: errorMessage(error) };
  revalidatePath(`/app/offers/${offerId}`);
  return { ok: true };
}

/** Bestätigt einen einzelnen Schätzwert. Die Herkunft ändert nur der Nutzer. */
export async function confirmEstimate(offerId: string, roomId: string, dim: "length" | "width" | "height"): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const patch =
    dim === "length" ? { length_estimate_confirmed: true } : dim === "width" ? { width_estimate_confirmed: true } : { height_estimate_confirmed: true };
  const { error } = await supabase
    .from("rooms")
    .update(patch)
    .eq("id", roomId)
    .eq("offer_id", offerId)
    .eq(`${dim}_source`, "estimated");
  if (error) return { error: errorMessage(error) };
  revalidatePath(`/app/offers/${offerId}`);
  return { ok: true };
}

async function loadLogo(supabase: SupabaseClient<Database>, path: string | null): Promise<Buffer | null> {
  if (!path) return null;
  const { data } = await supabase.storage.from("logos").download(path);
  return data ? Buffer.from(await data.arrayBuffer()) : null;
}

async function storeVersionPdf(
  supabase: SupabaseClient<Database>,
  companyId: string,
  offerId: string,
  versionId: string,
  snapshot: OfferSnapshot,
): Promise<string | null> {
  const pdf = await renderOfferPdf(snapshot, await loadLogo(supabase, snapshot.company.logo_path));
  const path = `${companyId}/${offerId}/v${snapshot.version_number}-${versionId}.pdf`;
  const up = await supabase.storage.from("offer-pdfs").upload(path, pdf, { contentType: "application/pdf", upsert: false });
  if (up.error && !/exists/i.test(up.error.message)) return up.error.message;
  const { error } = await supabase.rpc("set_version_pdf", { p_version_id: versionId, p_path: path });
  return error ? error.message : null;
}

export async function approveOffer(offerId: string): Promise<ActionState> {
  const { supabase, companyId, company, settings } = await requireCompany();
  const loaded = await loadOffer(supabase, offerId);
  if (!loaded) return { error: "Angebot nicht gefunden" };
  if (loaded.offer.status !== "draft") return { error: "Angebot ist nicht im Entwurf" };
  const evaluation = evaluateLoaded(loaded, settings);
  if (evaluation.blockers.length) return { error: `Freigabe gesperrt: ${evaluation.blockers.join(" · ")}` };

  const { data: customer } = await supabase.from("customers").select("*").eq("id", loaded.offer.customer_id!).single();
  const snapshot = buildSnapshot({ loaded, evaluation, company, settings, customer, today: todayIso(), draft: false });

  const { data, error } = await supabase.rpc("approve_offer", {
    p_offer_id: offerId,
    p_expected_updated_at: loaded.offer.updated_at,
    p_snapshot: snapshot as never,
  });
  if (error || !data?.[0]) return { error: errorMessage(error) };
  const { version_id } = data[0];

  const { data: version } = await supabase.from("offer_versions").select("snapshot").eq("id", version_id).single();
  const pdfError = await storeVersionPdf(supabase, companyId, offerId, version_id, version!.snapshot as unknown as OfferSnapshot);
  revalidatePath(`/app/offers/${offerId}`);
  revalidatePath("/app/offers");
  if (pdfError) return { ok: true, message: `Freigegeben. PDF konnte nicht erstellt werden (${pdfError}) – bitte erneut erzeugen.` };
  return { ok: true, message: "Freigegeben. Version und PDF sind gespeichert." };
}

export async function regenerateVersionPdf(offerId: string, versionId: string): Promise<ActionState> {
  const { supabase, companyId } = await requireCompany();
  const { data: version } = await supabase.from("offer_versions").select("*").eq("id", versionId).eq("offer_id", offerId).single();
  if (!version) return { error: "Version nicht gefunden" };
  if (version.pdf_path) return { ok: true, message: "PDF ist bereits vorhanden" };
  const err = await storeVersionPdf(supabase, companyId, offerId, versionId, version.snapshot as unknown as OfferSnapshot);
  revalidatePath(`/app/offers/${offerId}`);
  return err ? { error: err } : { ok: true, message: "PDF erzeugt" };
}

export async function setOfferStatus(offerId: string, to: OfferStatus): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const { data: offer } = await supabase.from("offers").select("status").eq("id", offerId).single();
  if (!offer) return { error: "Angebot nicht gefunden" };
  if (to === "approved") return { error: "Freigabe nur über die Freigabeprüfung" };
  try {
    assertTransition(offer.status as OfferStatus, to);
  } catch (e) {
    return { error: (e as Error).message };
  }
  const { error } = await supabase.from("offers").update({ status: to }).eq("id", offerId);
  if (error) return { error: errorMessage(error) };
  revalidatePath(`/app/offers/${offerId}`);
  revalidatePath("/app/offers");
  return { ok: true };
}

/** Kopiert ein Angebot als neuen Entwurf (aktuelle Daten, neue Bestätigungen nötig). */
export async function duplicateOffer(offerId: string): Promise<void> {
  const { supabase, settings } = await requireCompany();
  const loaded = await loadOffer(supabase, offerId);
  if (!loaded) throw new Error("Angebot nicht gefunden");
  const { data: copy, error } = await supabase
    .from("offers")
    .insert({
      customer_id: loaded.offer.customer_id,
      title: loaded.offer.title,
      description: loaded.offer.description,
      discount_percent: loaded.offer.discount_percent,
      valid_until: addDays(todayIso(), settings.validity_days),
    })
    .select("id, updated_at")
    .single();
  if (error) throw new Error(errorMessage(error));

  const roomMap = new Map(loaded.rooms.map((r) => [r.id, randomUUID()]));
  const { error: saveErr } = await supabase.rpc("save_offer_draft", {
    p_offer_id: copy.id,
    p_expected_updated_at: copy.updated_at,
    p_payload: {
      header: {
        customer_id: loaded.offer.customer_id,
        title: loaded.offer.title,
        description: loaded.offer.description ?? "",
        valid_until: addDays(todayIso(), settings.validity_days),
        discount_percent: String(loaded.offer.discount_percent),
      },
      rooms: loaded.rooms.map((r, i) => ({
        id: roomMap.get(r.id), name: r.name, position: i,
        length: r.length, length_source: r.lengthSource,
        width: r.width, width_source: r.widthSource,
        height: r.height, height_source: r.heightSource,
        openings: r.openings.map((o) => ({ ...o })),
      })),
      items: loaded.items.map((it, i) => ({
        id: randomUUID(), service_id: it.serviceId, room_id: it.roomId ? roomMap.get(it.roomId) : null,
        area_kind: it.areaKind, description: it.description, quantity: it.quantity, unit: it.unit,
        unit_price_cents: it.unitPriceCents, tax_rate: it.taxRate, quantity_source: it.quantitySource,
        quantity_reason: it.quantityReason, calculation_trace: null, position: i,
      })),
    } as never,
  });
  if (saveErr) throw new Error(errorMessage(saveErr));
  revalidatePath("/app/offers");
  redirect(`/app/offers/${copy.id}`);
}

export async function deleteOffer(offerId: string): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const { error } = await supabase.from("offers").delete().eq("id", offerId);
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app/offers");
  redirect("/app/offers");
}
