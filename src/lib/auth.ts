import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isBackendConfigured } from "@/lib/env";

/** Angemeldeter Nutzer oder Weiterleitung zur Anmeldung. */
export const requireUser = cache(async () => {
  if (!isBackendConfigured()) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  return { supabase, user: data.user };
});

/**
 * Betrieb des angemeldeten Nutzers. Die company_id wird immer serverseitig
 * aus der Sitzung ermittelt – nie aus Formularen oder URLs übernommen.
 */
export const requireCompany = cache(async () => {
  const { supabase, user } = await requireUser();
  const { data: member } = await supabase
    .from("company_members")
    .select("company_id, role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!member) redirect("/app/onboarding");
  const [{ data: company }, { data: settings }] = await Promise.all([
    supabase.from("companies").select("*").eq("id", member.company_id).single(),
    supabase.from("company_settings").select("*").eq("company_id", member.company_id).single(),
  ]);
  if (!company || !settings) redirect("/app/onboarding");
  return { supabase, user, companyId: member.company_id, company, settings };
});
