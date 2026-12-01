"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Alert } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { initialState } from "@/lib/action-state";
import { requestPasswordReset, signIn, signUp, updatePassword } from "./actions";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useActionState(signIn, initialState);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Anmelden</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {notice && <Alert variant="success">{notice}</Alert>}
          {state.error && <Alert variant="error">{state.error}</Alert>}
          <input type="hidden" name="next" value={next} />
          <Field label="E-Mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Passwort" htmlFor="password">
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </Field>
          <SubmitButton className="w-full">Anmelden</SubmitButton>
          <div className="flex justify-between text-sm">
            <Link href="/register" className="text-primary hover:underline">Konto erstellen</Link>
            <Link href="/forgot-password" className="text-muted-foreground hover:underline">Passwort vergessen?</Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(signUp, initialState);
  if (state.ok) return <Alert variant="success">{state.message}</Alert>;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Konto erstellen</CardTitle>
        <CardDescription>Für Inhaber von Malerbetrieben. Ein Konto je Betrieb.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {state.error && <Alert variant="error">{state.error}</Alert>}
          <Field label="E-Mail" htmlFor="email" error={state.fieldErrors?.email}>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </Field>
          <Field label="Passwort" htmlFor="password" hint="Mindestens 10 Zeichen" error={state.fieldErrors?.password}>
            <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} />
          </Field>
          <Field label="Passwort wiederholen" htmlFor="password2" error={state.fieldErrors?.password2}>
            <Input id="password2" name="password2" type="password" autoComplete="new-password" required />
          </Field>
          <SubmitButton className="w-full">Registrieren</SubmitButton>
          <p className="text-center text-sm">
            <Link href="/login" className="text-primary hover:underline">Ich habe schon ein Konto</Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, initialState);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Passwort zurücksetzen</CardTitle>
      </CardHeader>
      <CardContent>
        {state.ok ? (
          <Alert variant="success">{state.message}</Alert>
        ) : (
          <form action={action} className="space-y-4">
            <Field label="E-Mail" htmlFor="email" error={state.fieldErrors?.email}>
              <Input id="email" name="email" type="email" required />
            </Field>
            <SubmitButton className="w-full">Link anfordern</SubmitButton>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, initialState);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Neues Passwort</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-4">
          {state.error && <Alert variant="error">{state.error}</Alert>}
          <Field label="Neues Passwort" htmlFor="password" error={state.fieldErrors?.password}>
            <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} />
          </Field>
          <Field label="Wiederholen" htmlFor="password2" error={state.fieldErrors?.password2}>
            <Input id="password2" name="password2" type="password" autoComplete="new-password" required />
          </Field>
          <SubmitButton className="w-full">Speichern</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
