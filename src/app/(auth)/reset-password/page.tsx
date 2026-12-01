import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isBackendConfigured } from "@/lib/env";
import { ResetPasswordForm } from "../auth-forms";

export const metadata: Metadata = { title: "Neues Passwort" };

export default async function ResetPasswordPage() {
  if (!isBackendConfigured()) redirect("/forgot-password");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/forgot-password");
  return <ResetPasswordForm />;
}
