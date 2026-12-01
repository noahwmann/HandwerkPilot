"use server";

import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { str, type ActionState } from "@/lib/action-state";

async function removeFolder(admin: ReturnType<typeof createAdminClient>, bucket: string, prefix: string) {
  // Dateien rekursiv auflisten (Pfad: <company_id>/...)
  const stack = [prefix];
  const files: string[] = [];
  while (stack.length) {
    const dir = stack.pop()!;
    const { data } = await admin.storage.from(bucket).list(dir, { limit: 1000 });
    for (const entry of data ?? []) {
      const path = `${dir}/${entry.name}`;
      if (entry.id === null) stack.push(path);
      else files.push(path);
    }
  }
  for (let i = 0; i < files.length; i += 100) await admin.storage.from(bucket).remove(files.slice(i, i + 100));
}

/**
 * Löscht Konto und Betrieb vollständig (inkl. freigegebener Versionen und Dateien).
 * Einzige Stelle, die den Service-Role-Key nutzt.
 */
export async function deleteAccount(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user, companyId, company } = await requireCompany();
  if (str(form, "confirm") !== company.name) return { error: "Bitte den Namen des Betriebs exakt eingeben." };

  const admin = createAdminClient();
  await removeFolder(admin, "logos", companyId);
  await removeFolder(admin, "offer-pdfs", companyId);
  const { error } = await admin.from("companies").delete().eq("id", companyId);
  if (error) return { error: "Löschen fehlgeschlagen. Bitte später erneut versuchen." };
  await admin.auth.admin.deleteUser(user.id);
  await supabase.auth.signOut();
  redirect("/?konto=geloescht");
}
