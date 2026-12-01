"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { numeric } from "@/lib/numeric";
import { errorMessage, type ActionState } from "@/lib/action-state";
import { companySchema, fieldErrors, formToObject, COMPANY_KEYS, parseSettings } from "@/lib/validation/company";
import { PAINTING_TEMPLATE } from "@/trades/painting";

export async function createCompany(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireUser();
  const company = companySchema.safeParse(formToObject(form, COMPANY_KEYS));
  const settings = parseSettings(form);
  if (!company.success || !settings.success) {
    return {
      error: "Bitte die markierten Felder prüfen.",
      fieldErrors: {
        ...(company.success ? {} : fieldErrors(company.error)),
        ...(settings.success ? {} : fieldErrors(settings.error)),
      },
    };
  }

  const { data: companyId, error } = await supabase.rpc("create_company", { p_name: company.data.name });
  if (error || !companyId) return { error: errorMessage(error) };

  const [c, s] = await Promise.all([
    supabase.from("companies").update(company.data).eq("id", companyId),
    supabase.from("company_settings").update({
      ...settings.data,
      default_tax_rate: numeric(settings.data.default_tax_rate),
      opening_threshold_m2: numeric(settings.data.opening_threshold_m2),
    }).eq("company_id", companyId),
  ]);
  if (c.error || s.error) return { error: errorMessage(c.error ?? s.error) };

  if (form.get("template") === "on") {
    const { error: tErr } = await supabase.from("services").insert(
      PAINTING_TEMPLATE.map((t) => ({
        name: t.name,
        description: t.description,
        unit: t.unit,
        task_key: t.taskKey,
        tax_rate: numeric(settings.data.default_tax_rate),
        net_price_cents: null,
      })),
    );
    if (tErr) return { error: errorMessage(tErr) };
  }
  redirect(form.get("template") === "on" ? "/app/services?welcome=1" : "/app");
}
