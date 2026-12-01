"use client";

import { useState } from "react";
import { Field, Input, Textarea } from "@/components/ui/form";
import type { Database } from "@/lib/supabase/database.types";

type Company = Partial<Database["public"]["Tables"]["companies"]["Row"]>;
type Settings = Partial<Database["public"]["Tables"]["company_settings"]["Row"]>;

const de = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n).replace(".", ","));

export function CompanyFields({ company, errors }: { company?: Company; errors?: Record<string, string> }) {
  const f = (name: keyof Company & string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={label} htmlFor={name} error={errors?.[name]}>
      <Input id={name} name={name} defaultValue={(company?.[name] as string | null) ?? ""} {...props} />
    </Field>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {f("name", "Name des Betriebs *", { required: true })}
      {f("owner_name", "Inhaber/in")}
      {f("street", "Straße und Hausnummer")}
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-1">{f("postal_code", "PLZ")}</div>
        <div className="col-span-2">{f("city", "Ort")}</div>
      </div>
      {f("phone", "Telefon", { type: "tel" })}
      {f("email", "E-Mail", { type: "email" })}
      {f("website", "Webseite")}
      {f("tax_number", "Steuernummer")}
      {f("vat_id", "USt-IdNr.")}
      {f("bank_name", "Bank")}
      {f("iban", "IBAN")}
      {f("bic", "BIC")}
    </div>
  );
}

export function SettingsFields({ settings, errors }: { settings?: Settings; errors?: Record<string, string> }) {
  const [rule, setRule] = useState<string>(settings?.opening_rule ?? "");
  const [small, setSmall] = useState<boolean>(settings?.small_business ?? false);
  return (
    <div className="space-y-5">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Abzug von Öffnungen (Türen, Fenster) bei Wandflächen *</legend>
        <p className="text-xs text-muted-foreground">
          Es gibt bewusst keine Voreinstellung. Aufmaßregeln nach VOB/C (DIN 18363) bitte fachlich prüfen.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="opening_rule" value="all" checked={rule === "all"} onChange={() => setRule("all")} required />
          Alle Öffnungen abziehen
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="opening_rule" value="threshold" checked={rule === "threshold"} onChange={() => setRule("threshold")} />
          Nur Öffnungen über einem Grenzwert je Öffnung abziehen
        </label>
        {rule === "threshold" && (
          <Field label="Grenzwert in m² je Öffnung" htmlFor="opening_threshold_m2" error={errors?.opening_threshold_m2} className="max-w-48">
            <Input id="opening_threshold_m2" name="opening_threshold_m2" inputMode="decimal" defaultValue={de(settings?.opening_threshold_m2)} required />
          </Field>
        )}
        {errors?.opening_rule && <p className="text-xs text-destructive">{errors.opening_rule}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Standard-Steuersatz in %" htmlFor="default_tax_rate" error={errors?.default_tax_rate} hint="Vor echter Nutzung steuerlich prüfen lassen">
          <Input id="default_tax_rate" name="default_tax_rate" inputMode="decimal" defaultValue={de(settings?.default_tax_rate ?? 19)} required />
        </Field>
        <Field label="Gültigkeit von Angeboten (Tage)" htmlFor="validity_days" error={errors?.validity_days}>
          <Input id="validity_days" name="validity_days" type="number" min={1} max={365} defaultValue={settings?.validity_days ?? 30} required />
        </Field>
        <Field label="Löschfrist Anfragetexte (Tage)" htmlFor="ai_retention_days" error={errors?.ai_retention_days} hint="Anfragetexte und KI-Ausgaben werden danach geleert">
          <Input id="ai_retention_days" name="ai_retention_days" type="number" min={1} max={3650} defaultValue={settings?.ai_retention_days ?? 90} required />
        </Field>
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="small_business" checked={small} onChange={(e) => setSmall(e.target.checked)} />
          Kleinunternehmer (keine Umsatzsteuer ausweisen)
        </label>
        {small && (
          <Field label="Hinweistext im Angebot" htmlFor="small_business_note" hint="Wortlaut vor echter Nutzung steuerlich prüfen lassen">
            <Input
              id="small_business_note"
              name="small_business_note"
              defaultValue={settings?.small_business_note ?? "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet."}
            />
          </Field>
        )}
      </div>

      <Field label="Zahlungsbedingungen" htmlFor="payment_terms" error={errors?.payment_terms}>
        <Textarea id="payment_terms" name="payment_terms" defaultValue={settings?.payment_terms ?? ""} placeholder="z. B. Zahlbar innerhalb von 14 Tagen nach Rechnungsstellung ohne Abzug." />
      </Field>
    </div>
  );
}
