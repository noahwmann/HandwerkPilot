import { z } from "zod";
import { parseDecimal } from "@/core/decimal";
import { parseEuroToCents } from "@/core/money";
import { TASK_KEYS, TASK_LABELS, UNITS, parseUnit, type TaskKey, type Unit } from "@/trades/painting";

export interface ServiceDraft {
  name: string;
  description: string | null;
  unit: Unit;
  net_price_cents: number | null;
  tax_rate: string | null;
  task_key: TaskKey | null;
}

export type RowResult =
  | { ok: true; value: ServiceDraft; warnings: string[] }
  | { ok: false; errors: string[] };

function parseTaskKey(input: string): TaskKey | null | "invalid" {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if ((TASK_KEYS as readonly string[]).includes(s)) return s as TaskKey;
  const byLabel = (Object.entries(TASK_LABELS) as [TaskKey, string][]).find(([, l]) => l.toLowerCase() === s);
  return byLabel ? byLabel[0] : "invalid";
}

/**
 * Prüft eine Leistung aus Formular oder CSV. Ungültige Werte werden als Fehler
 * benannt und NICHT still verändert (z. B. kein Runden von „8,505 €“).
 */
export function validateServiceRow(raw: {
  name?: string;
  description?: string;
  unit?: string;
  price?: string;
  tax_rate?: string;
  task_key?: string;
}, defaults: { taxRate: string }): RowResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const name = (raw.name ?? "").trim();
  if (!name) errors.push("Bezeichnung fehlt");
  if (name.length > 200) errors.push("Bezeichnung zu lang (max. 200 Zeichen)");

  const description = (raw.description ?? "").trim() || null;
  if (description && description.length > 2000) errors.push("Beschreibung zu lang (max. 2000 Zeichen)");

  const unit = parseUnit(raw.unit ?? "");
  if (!unit) errors.push(`Einheit „${raw.unit ?? ""}“ unbekannt (erlaubt: m², lfm, Stück, Std., Pauschale)`);

  let price: number | null = null;
  try {
    price = parseEuroToCents(raw.price ?? "");
    if (price !== null && price < 0) errors.push("Preis darf nicht negativ sein");
    if (price === null) warnings.push("Kein Preis – Position bleibt im Angebot offen, bis ein Preis eingetragen ist");
  } catch (e) {
    errors.push((e as Error).message);
  }

  let taxRate: string | null = defaults.taxRate;
  const taxRaw = (raw.tax_rate ?? "").replace("%", "").trim();
  if (taxRaw) {
    const d = parseDecimal(taxRaw);
    if (!d || d.isNegative() || d.greaterThan(100)) errors.push(`Steuersatz „${raw.tax_rate}“ ungültig`);
    else taxRate = d.toFixed();
  }

  const task = parseTaskKey(raw.task_key ?? "");
  if (task === "invalid") errors.push(`Arbeitsschlüssel „${raw.task_key}“ unbekannt`);

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    warnings,
    value: { name, description, unit: unit!, net_price_cents: price, tax_rate: taxRate, task_key: task === "invalid" ? null : task },
  };
}

export const serviceImportSchema = z.array(
  z.object({
    name: z.string().optional(),
    description: z.string().optional(),
    unit: z.string().optional(),
    price: z.string().optional(),
    tax_rate: z.string().optional(),
    task_key: z.string().optional(),
  }),
).max(2000, "Höchstens 2000 Zeilen je Import");

export const UNIT_OPTIONS = UNITS;
