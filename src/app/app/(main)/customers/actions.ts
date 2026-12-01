"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { errorMessage, type ActionState } from "@/lib/action-state";
import { CUSTOMER_KEYS, customerSchema } from "@/lib/validation/customer";
import { fieldErrors, formToObject } from "@/lib/validation/company";

export async function saveCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const parsed = customerSchema.safeParse(formToObject(form, CUSTOMER_KEYS));
  if (!parsed.success) return { error: "Bitte die markierten Felder prüfen.", fieldErrors: fieldErrors(parsed.error) };
  const id = form.get("id");
  const returnTo = form.get("returnTo");

  if (typeof id === "string" && id) {
    const { error } = await supabase.from("customers").update(parsed.data).eq("id", id);
    if (error) return { error: errorMessage(error) };
    revalidatePath("/app/customers");
    return { ok: true, message: "Gespeichert." };
  }
  const { data, error } = await supabase.from("customers").insert(parsed.data).select("id").single();
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app/customers");
  if (typeof returnTo === "string" && returnTo.startsWith("/app/")) redirect(returnTo);
  redirect(`/app/customers/${data.id}`);
}

export async function deleteCustomer(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await requireCompany();
  const id = String(form.get("id") ?? "");
  const { count } = await supabase.from("offers").select("id", { count: "exact", head: true }).eq("customer_id", id);
  if (count && count > 0) {
    return {
      error: `Dieser Kunde hat ${count} Angebot(e). Freigegebene Angebote bleiben aus Nachweisgründen erhalten; daher kann der Kunde nicht gelöscht werden. Entwürfe kannst du zuerst löschen.`,
    };
  }
  const { error } = await supabase.from("customers").delete().eq("id", id);
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app/customers");
  redirect("/app/customers");
}
