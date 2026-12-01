"use client";

import { useActionState } from "react";
import { CompanyFields, SettingsFields } from "@/components/company-fields";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import { createCompany } from "./actions";

export function OnboardingForm() {
  const [state, action] = useActionState(createCompany, initialState);
  return (
    <form action={action} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <Card>
        <CardHeader>
          <CardTitle>Dein Betrieb</CardTitle>
          <CardDescription>Diese Angaben erscheinen im Angebot.</CardDescription>
        </CardHeader>
        <CardContent>
          <CompanyFields errors={state.fieldErrors} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Kalkulation</CardTitle>
        </CardHeader>
        <CardContent>
          <SettingsFields errors={state.fieldErrors} />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-5">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="template" defaultChecked className="mt-0.5" />
            <span>
              Malervorlage übernehmen (Leistungen <strong>ohne Preise</strong> – du trägst deine eigenen Preise ein)
            </span>
          </label>
        </CardContent>
      </Card>
      <SubmitButton size="lg">Betrieb anlegen</SubmitButton>
    </form>
  );
}
