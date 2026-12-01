"use client";

import { useActionState } from "react";
import { CompanyFields, SettingsFields } from "@/components/company-fields";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState, type ActionState } from "@/lib/action-state";
import type { Database } from "@/lib/supabase/database.types";
import { saveCompany, saveSettings, uploadLogo } from "./actions";

type Tables = Database["public"]["Tables"];

function Status({ state }: { state: ActionState }) {
  if (state.error) return <Alert variant="error">{state.error}</Alert>;
  if (state.ok) return <Alert variant="success">{state.message}</Alert>;
  return null;
}

export function CompanyForm({ company }: { company: Tables["companies"]["Row"] }) {
  const [state, action] = useActionState(saveCompany, initialState);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Betrieb</CardTitle>
        <CardDescription>Erscheint im Briefkopf des Angebots.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <Status state={state} />
          <CompanyFields company={company} errors={state.fieldErrors} />
          <SubmitButton>Speichern</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}

export function SettingsForm({ settings }: { settings: Tables["company_settings"]["Row"] }) {
  const [state, action] = useActionState(saveSettings, initialState);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kalkulation und Angebote</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          <Status state={state} />
          <SettingsFields settings={settings} errors={state.fieldErrors} />
          <SubmitButton>Speichern</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}

export function LogoForm() {
  const [state, action] = useActionState(uploadLogo, initialState);
  return (
    <form action={action} className="space-y-3">
      <Status state={state} />
      <Input type="file" name="logo" accept="image/png,image/jpeg" aria-label="Logo-Datei" />
      <SubmitButton variant="outline">Logo hochladen</SubmitButton>
    </form>
  );
}
