"use server";

import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/auth";
import { numeric } from "@/lib/numeric";
import { errorMessage, type ActionState } from "@/lib/action-state";
import { companySchema, fieldErrors, formToObject, COMPANY_KEYS, parseSettings } from "@/lib/validation/company";

export async function saveCompany(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, companyId } = await requireCompany();
  const company = companySchema.safeParse(formToObject(form, COMPANY_KEYS));
  if (!company.success) return { error: "Bitte die markierten Felder prüfen.", fieldErrors: fieldErrors(company.error) };
  const { error } = await supabase.from("companies").update(company.data).eq("id", companyId);
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Gespeichert." };
}

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, companyId } = await requireCompany();
  const settings = parseSettings(form);
  if (!settings.success) return { error: "Bitte die markierten Felder prüfen.", fieldErrors: fieldErrors(settings.error) };
  const { error } = await supabase.from("company_settings").update({
      ...settings.data,
      default_tax_rate: numeric(settings.data.default_tax_rate),
      opening_threshold_m2: numeric(settings.data.opening_threshold_m2),
    }).eq("company_id", companyId);
  if (error) return { error: errorMessage(error) };
  revalidatePath("/app", "layout");
  return { ok: true, message: "Gespeichert. Bestehende Entwürfe werden beim nächsten Öffnen neu berechnet." };
}

const MAX_LOGO = 2 * 1024 * 1024;

function sniffImage(bytes: Uint8Array): "image/png" | "image/jpeg" | null {
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  return null;
}

export async function uploadLogo(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, companyId, company } = await requireCompany();
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Bitte eine Datei wählen." };
  if (file.size > MAX_LOGO) return { error: "Das Logo darf höchstens 2 MB groß sein." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return { error: "Nur PNG- oder JPEG-Bilder sind erlaubt." };

  const path = `${companyId}/logo-${Date.now()}.${type === "image/png" ? "png" : "jpg"}`;
  const { error } = await supabase.storage.from("logos").upload(path, bytes, { contentType: type });
  if (error) return { error: errorMessage(error) };
  const { error: uErr } = await supabase.from("companies").update({ logo_path: path }).eq("id", companyId);
  if (uErr) return { error: errorMessage(uErr) };
  if (company.logo_path) await supabase.storage.from("logos").remove([company.logo_path]);
  revalidatePath("/app/settings");
  return { ok: true, message: "Logo gespeichert." };
}

export async function removeLogo(): Promise<void> {
  const { supabase, companyId, company } = await requireCompany();
  if (!company.logo_path) return;
  await supabase.from("companies").update({ logo_path: null }).eq("id", companyId);
  await supabase.storage.from("logos").remove([company.logo_path]);
  revalidatePath("/app/settings");
}
