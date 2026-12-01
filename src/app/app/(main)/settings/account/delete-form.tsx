"use client";

import { useActionState } from "react";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import { deleteAccount } from "./actions";

export function DeleteAccountForm({ companyName }: { companyName: string }) {
  const [state, action] = useActionState(deleteAccount, initialState);
  return (
    <form action={action} className="space-y-3">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <Field label={`Zur Bestätigung „${companyName}“ eingeben`} htmlFor="confirm">
        <Input id="confirm" name="confirm" autoComplete="off" />
      </Field>
      <SubmitButton variant="destructive">Konto und alle Daten endgültig löschen</SubmitButton>
    </form>
  );
}
