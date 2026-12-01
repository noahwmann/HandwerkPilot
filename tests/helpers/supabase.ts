import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";

// Testhilfen. Der Secret Key wird ausschließlich in Tests verwendet,
// um Testnutzer anzulegen – nie für die geprüften Aktionen selbst.
function loadEnv() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const i = line.indexOf("=");
    if (i > 0 && !process.env[line.slice(0, i)]) process.env[line.slice(0, i)] = line.slice(i + 1);
  }
}
loadEnv();

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUBLISHABLE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET = process.env.SUPABASE_SECRET_KEY!;

export function admin(): SupabaseClient {
  return createClient(SUPABASE_URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function anon(): SupabaseClient {
  return createClient(SUPABASE_URL, PUBLISHABLE, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface TestTenant {
  client: SupabaseClient;
  userId: string;
  companyId: string;
  email: string;
}

/** Legt einen bestätigten Testnutzer samt Betrieb an (synthetische Daten). */
export async function createTenant(label: string): Promise<TestTenant> {
  const email = `test-${label}-${randomUUID().slice(0, 8)}@example.test`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = anon();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  const { data: companyId, error: cErr } = await client.rpc("create_company", { p_name: `Testbetrieb ${label}` });
  if (cErr) throw cErr;
  return { client, userId: data.user!.id, companyId: companyId as string, email };
}

export async function deleteTenant(t: TestTenant) {
  await admin().from("companies").delete().eq("id", t.companyId);
  await admin().auth.admin.deleteUser(t.userId);
}
