"use client";

import { useActionState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import { centsToInput } from "@/core/money";
import type { Database } from "@/lib/supabase/database.types";
import { TASK_KEYS, TASK_LABELS, UNITS, UNIT_LABELS } from "@/trades/painting";
import { saveService } from "./actions";

type Service = Database["public"]["Tables"]["services"]["Row"];

export function ServiceForm({ service, defaultTaxRate }: { service?: Service; defaultTaxRate: string }) {
  const [state, action] = useActionState(saveService, initialState);
  return (
    <form action={action} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.ok && <Alert variant="success">{state.message}</Alert>}
      {service && <input type="hidden" name="id" value={service.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bezeichnung *" htmlFor="name">
          <Input id="name" name="name" defaultValue={service?.name ?? ""} required />
        </Field>
        <Field label="Einheit *" htmlFor="unit">
          <Select id="unit" name="unit" defaultValue={service?.unit ?? "m2"}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{UNIT_LABELS[u]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Nettopreis je Einheit in €" htmlFor="price" hint="Enthält alles, was diese Position abrechnet (Material und Lohn). Leer = noch kein Preis.">
          <Input id="price" name="price" inputMode="decimal" placeholder="z. B. 8,50" defaultValue={centsToInput(service?.net_price_cents ?? null)} />
        </Field>
        <Field label="Steuersatz in %" htmlFor="tax_rate">
          <Input id="tax_rate" name="tax_rate" inputMode="decimal" defaultValue={String(service?.tax_rate ?? defaultTaxRate).replace(".", ",")} />
        </Field>
        <Field label="Arbeit (für die Zuordnung aus Anfragen)" htmlFor="task_key">
          <Select id="task_key" name="task_key" defaultValue={service?.task_key ?? ""}>
            <option value="">– keine –</option>
            {TASK_KEYS.map((k) => (
              <option key={k} value={k}>{TASK_LABELS[k]}</option>
            ))}
          </Select>
        </Field>
        {service && (
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={service.active} /> Aktiv
          </label>
        )}
      </div>
      <Field label="Beschreibung (erscheint im Angebot)" htmlFor="description">
        <Textarea id="description" name="description" defaultValue={service?.description ?? ""} />
      </Field>
      <SubmitButton>{service ? "Speichern" : "Leistung anlegen"}</SubmitButton>
    </form>
  );
}
