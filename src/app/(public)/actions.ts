"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BACKEND_MISSING_MESSAGE, isBackendConfigured } from "@/lib/env";
import { str, type ActionState } from "@/lib/action-state";

const schema = z.object({
  name: z.string().trim().min(1, "Name fehlt").max(200),
  email: z.email("Ungültige E-Mail-Adresse").max(200),
  company_name: z.string().trim().max(200),
  message: z.string().trim().max(2000),
});

export async function signupPilot(_: ActionState, form: FormData): Promise<ActionState> {
  if (str(form, "website")) return { ok: true, message: "Danke!" }; // Honeypot
  if (!isBackendConfigured()) return { error: BACKEND_MISSING_MESSAGE };
  if (form.get("consent") !== "on") return { error: "Bitte der Verarbeitung deiner Angaben zustimmen." };
  const parsed = schema.safeParse({ name: str(form, "name"), email: str(form, "email"), company_name: str(form, "company_name"), message: str(form, "message") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.from("pilot_signups").insert({
    name: parsed.data.name,
    email: parsed.data.email,
    company_name: parsed.data.company_name || null,
    message: parsed.data.message || null,
    trade: "Maler",
  });
  if (error) return { error: "Die Anmeldung konnte nicht gespeichert werden. Bitte später erneut versuchen." };
  return { ok: true, message: "Danke! Wir melden uns, sobald ein Platz im Pilot frei ist." };
}
