import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "Betrieb einrichten" };

export default async function OnboardingPage() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("company_members").select("company_id").eq("user_id", user.id).maybeSingle();
  if (data) redirect("/app");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold">Betrieb einrichten</h1>
      <p className="mb-6 text-sm text-muted-foreground">Einmalig: Stammdaten und Kalkulationsregeln.</p>
      <OnboardingForm />
    </main>
  );
}
