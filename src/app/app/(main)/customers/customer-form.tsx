"use client";

import { useActionState } from "react";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import type { Database } from "@/lib/supabase/database.types";
import { deleteCustomer, saveCustomer } from "./actions";

type Customer = Database["public"]["Tables"]["customers"]["Row"];

export function CustomerForm({ customer, returnTo }: { customer?: Customer; returnTo?: string }) {
  const [state, action] = useActionState(saveCustomer, initialState);
  const e = state.fieldErrors;
  const v = (k: keyof Customer) => (customer?.[k] as string | null) ?? "";
  return (
    <form action={action} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.ok && <Alert variant="success">{state.message}</Alert>}
      {customer && <input type="hidden" name="id" value={customer.id} />}
      {returnTo && <input type="hidden" name="returnTo" value={returnTo} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name *" htmlFor="name" error={e?.name}>
          <Input id="name" name="name" defaultValue={v("name")} required />
        </Field>
        <Field label="Firma" htmlFor="company_name" error={e?.company_name}>
          <Input id="company_name" name="company_name" defaultValue={v("company_name")} />
        </Field>
        <Field label="E-Mail" htmlFor="email" error={e?.email}>
          <Input id="email" name="email" type="email" defaultValue={v("email")} />
        </Field>
        <Field label="Telefon" htmlFor="phone" error={e?.phone}>
          <Input id="phone" name="phone" type="tel" defaultValue={v("phone")} />
        </Field>
        <Field label="Straße und Hausnummer" htmlFor="street" error={e?.street}>
          <Input id="street" name="street" defaultValue={v("street")} />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="PLZ" htmlFor="postal_code" error={e?.postal_code}>
            <Input id="postal_code" name="postal_code" defaultValue={v("postal_code")} />
          </Field>
          <Field label="Ort" htmlFor="city" error={e?.city} className="col-span-2">
            <Input id="city" name="city" defaultValue={v("city")} />
          </Field>
        </div>
      </div>
      <Field label="Notizen (intern)" htmlFor="notes" error={e?.notes}>
        <Textarea id="notes" name="notes" defaultValue={v("notes")} />
      </Field>
      <SubmitButton>{customer ? "Speichern" : "Kunde anlegen"}</SubmitButton>
    </form>
  );
}

export function DeleteCustomerForm({ id }: { id: string }) {
  const [state, action] = useActionState(deleteCustomer, initialState);
  return (
    <form
      action={action}
      onSubmit={(ev) => {
        if (!confirm("Kunde wirklich löschen?")) ev.preventDefault();
      }}
      className="space-y-3"
    >
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="destructive">Kunde löschen</SubmitButton>
    </form>
  );
}
