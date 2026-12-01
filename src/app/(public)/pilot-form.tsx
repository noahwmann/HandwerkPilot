"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import { signupPilot } from "./actions";

export function PilotForm() {
  const [state, action] = useActionState(signupPilot, initialState);
  if (state.ok) return <Alert variant="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name *" htmlFor="p-name"><Input id="p-name" name="name" required /></Field>
        <Field label="E-Mail *" htmlFor="p-email"><Input id="p-email" name="email" type="email" required /></Field>
        <Field label="Betrieb" htmlFor="p-company" className="sm:col-span-2"><Input id="p-company" name="company_name" /></Field>
      </div>
      <Field label="Nachricht (optional)" htmlFor="p-message"><Textarea id="p-message" name="message" /></Field>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>Ich bin einverstanden, dass meine Angaben zur Kontaktaufnahme für den Pilot gespeichert werden. Details in der <Link className="underline" href="/datenschutz">Datenschutzerklärung</Link>.</span>
      </label>
      <SubmitButton>Für den Pilot anmelden</SubmitButton>
    </form>
  );
}
