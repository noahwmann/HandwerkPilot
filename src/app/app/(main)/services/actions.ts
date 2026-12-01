"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { errorMessage, str, type ActionState } from "@/lib/action-state";
import { numeric, numStr } from "@/lib/numeric";
import { serviceImportSchema, validateServiceRow, type ServiceDraft } from "@/lib/validation/service";
import { PAINTING_TEMPLATE } from "@/trades/painting";

function toRow(v: ServiceDraft) {
  return { ...v, tax_rate: numeric(v.tax_rate) };
}

export async function saveService(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, settings } = await requireCompany();
  const result = validateServiceRow(
    {
      name: str(form, "name"),
      description: str(form, "description"),
      unit: str(form, "unit"),
      price: str(form, "price"),
      tax_rate: str(form, "tax_rate"),
      task_key: str(form, "task_key"),
    },
    { taxRate: numStr(settings.default_tax_rate)! },
  );
  if (!result.ok) return { error: result.errors.join(" · ") };
  const id = str(form, "id");
  const active = form.get("active") === "on";
  if (id) {
    const { error } = await supabase.from("services").update({ ...toRow(result.value), active }).eq("id", id);
    if (error) return { error: errorMessage(error) };
    revalidatePath("/app/services");
    return { ok: true, message: "Gespeichert. Bestehende Angebote behalten ihre kopierten Preise." };
  }
  const { error } = await supabase.from("services").insert(toRow(result.value));
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app/services");
  redirect("/app/services");
}

export async function deleteService(form: FormData): Promise<void> {
  const { supabase } = await requireCompany();
  await supabase.from("services").delete().eq("id", String(form.get("id") ?? ""));
  revalidatePath("/app/services");
  redirect("/app/services");
}

export async function addTemplate(): Promise<void> {
  const { supabase, settings } = await requireCompany();
  const { data: existing } = await supabase.from("services").select("name");
  const names = new Set((existing ?? []).map((s) => s.name.toLowerCase()));
  const rows = PAINTING_TEMPLATE.filter((t) => !names.has(t.name.toLowerCase())).map((t) => ({
    name: t.name,
    description: t.description,
    unit: t.unit,
    task_key: t.taskKey,
    net_price_cents: null,
    tax_rate: settings.default_tax_rate,
  }));
  if (rows.length) await supabase.from("services").insert(rows);
  revalidatePath("/app/services");
}

export interface ImportResult extends ActionState {
  imported?: number;
  skipped?: number;
  rowErrors?: Array<{ row: number; errors: string[] }>;
}

/** Importiert nur gültige Zeilen. Fehlerhafte Zeilen werden mit Nummer gemeldet. */
export async function importServices(rowsJson: string, skipDuplicates: boolean): Promise<ImportResult> {
  const { supabase, settings } = await requireCompany();
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rowsJson);
  } catch {
    return { error: "Ungültige Daten" };
  }
  const parsed = serviceImportSchema.safeParse(parsedJson);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Daten" };

  const { data: existing } = await supabase.from("services").select("name");
  const seen = new Set((existing ?? []).map((s) => s.name.trim().toLowerCase()));
  const valid: ServiceDraft[] = [];
  const rowErrors: Array<{ row: number; errors: string[] }> = [];
  let skipped = 0;

  parsed.data.forEach((raw, i) => {
    const r = validateServiceRow(raw, { taxRate: numStr(settings.default_tax_rate)! });
    if (!r.ok) {
      rowErrors.push({ row: i + 2, errors: r.errors });
      return;
    }
    const key = r.value.name.toLowerCase();
    if (skipDuplicates && seen.has(key)) {
      skipped++;
      return;
    }
    seen.add(key);
    valid.push(r.value);
  });

  if (valid.length) {
    const { error } = await supabase.from("services").insert(valid.map(toRow));
    if (error) return { error: errorMessage(error), rowErrors };
  }
  revalidatePath("/app/services");
  return { ok: true, imported: valid.length, skipped, rowErrors };
}
