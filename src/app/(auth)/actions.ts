"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BACKEND_MISSING_MESSAGE, isBackendConfigured, publicEnv } from "@/lib/env";
import { str, type ActionState } from "@/lib/action-state";

const credentials = z.object({
  email: z.email("Bitte eine gültige E-Mail-Adresse eingeben"),
  password: z.string().min(10, "Mindestens 10 Zeichen"),
});

function safeNext(next: string): string {
  return next.startsWith("/app") && !next.startsWith("//") ? next : "/app";
}

export async function signIn(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isBackendConfigured()) return { error: BACKEND_MISSING_MESSAGE };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: str(form, "email"), password: str(form, "password") });
  if (error) {
    if (/not confirmed/i.test(error.message)) return { error: "Bitte bestätige zuerst deine E-Mail-Adresse." };
    return { error: "E-Mail oder Passwort ist falsch." };
  }
  redirect(safeNext(str(form, "next")));
}

export async function signUp(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isBackendConfigured()) return { error: BACKEND_MISSING_MESSAGE };
  const parsed = credentials.safeParse({ email: str(form, "email"), password: str(form, "password") });
  if (!parsed.success) {
    return { fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])) };
  }
  if (str(form, "password") !== str(form, "password2")) return { fieldErrors: { password2: "Passwörter stimmen nicht überein" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/app/onboarding` },
  });
  if (error) return { error: error.message };
  return { ok: true, message: "Fast geschafft: Wir haben dir eine E-Mail geschickt. Bitte bestätige deine Adresse über den Link." };
}

export async function requestPasswordReset(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isBackendConfigured()) return { error: BACKEND_MISSING_MESSAGE };
  const email = str(form, "email");
  if (!z.email().safeParse(email).success) return { fieldErrors: { email: "Bitte eine gültige E-Mail-Adresse eingeben" } };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${publicEnv.siteUrl()}/auth/confirm?next=/reset-password`,
  });
  // Immer dieselbe Antwort, damit nicht erkennbar ist, ob ein Konto existiert.
  return { ok: true, message: "Falls ein Konto existiert, ist eine E-Mail mit einem Link unterwegs." };
}

export async function updatePassword(_: ActionState, form: FormData): Promise<ActionState> {
  if (!isBackendConfigured()) return { error: BACKEND_MISSING_MESSAGE };
  const password = str(form, "password");
  if (password.length < 10) return { fieldErrors: { password: "Mindestens 10 Zeichen" } };
  if (password !== str(form, "password2")) return { fieldErrors: { password2: "Passwörter stimmen nicht überein" } };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "Das Passwort konnte nicht geändert werden. Ist der Link abgelaufen?" };
  redirect("/app");
}
