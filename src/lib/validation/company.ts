import { z } from "zod";
import { parseDecimal } from "@/core/decimal";

const opt = (max: number) =>
  z.string().trim().max(max, `Höchstens ${max} Zeichen`).transform((v) => (v === "" ? null : v));

const decimalString = (msg: string, check: (d: NonNullable<ReturnType<typeof parseDecimal>>) => boolean) =>
  z.string().trim().refine((v) => {
    const d = parseDecimal(v);
    return d !== null && check(d);
  }, msg).transform((v) => parseDecimal(v)!.toFixed());

export const companySchema = z.object({
  name: z.string().trim().min(1, "Name des Betriebs fehlt").max(200),
  owner_name: opt(200),
  street: opt(200),
  postal_code: opt(20),
  city: opt(100),
  phone: opt(50),
  email: opt(200).refine((v) => v === null || z.email().safeParse(v).success, "Ungültige E-Mail-Adresse"),
  website: opt(200),
  tax_number: opt(50),
  vat_id: opt(50),
  bank_name: opt(100),
  iban: opt(50),
  bic: opt(20),
});

export const settingsSchema = z
  .object({
    default_tax_rate: decimalString("Steuersatz zwischen 0 und 100", (d) => !d.isNegative() && d.lte(100)),
    small_business: z.boolean(),
    small_business_note: opt(500),
    payment_terms: opt(1000),
    validity_days: z.coerce.number().int("Ganze Zahl").min(1, "Mindestens 1 Tag").max(365, "Höchstens 365 Tage"),
    opening_rule: z.enum(["all", "threshold"], { error: "Bitte eine Abzugsregel wählen" }),
    opening_threshold_m2: z.string().trim(),
    ai_retention_days: z.coerce.number().int().min(1).max(3650),
  })
  .transform((v, ctx) => {
    let threshold: string | null = null;
    if (v.opening_rule === "threshold") {
      const d = parseDecimal(v.opening_threshold_m2);
      if (!d || !d.greaterThan(0)) {
        ctx.addIssue({ code: "custom", path: ["opening_threshold_m2"], message: "Grenzwert in m² größer als 0 angeben" });
        return z.NEVER;
      }
      threshold = d.toFixed();
    }
    return { ...v, opening_threshold_m2: threshold };
  });

export function formToObject(form: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, typeof form.get(k) === "string" ? (form.get(k) as string) : ""]));
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const COMPANY_KEYS = Object.keys(companySchema.shape);
export const SETTINGS_KEYS = [
  "default_tax_rate", "small_business_note", "payment_terms", "validity_days",
  "opening_rule", "opening_threshold_m2", "ai_retention_days",
];

export function parseSettings(form: FormData) {
  return settingsSchema.safeParse({
    ...formToObject(form, SETTINGS_KEYS),
    small_business: form.get("small_business") === "on",
  });
}
