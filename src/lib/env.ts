function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Umgebungsvariable ${name} fehlt (siehe .env.example)`);
  return value;
}

// NEXT_PUBLIC_* müssen literal referenziert werden, damit Next.js sie einbettet.
export const publicEnv = {
  supabaseUrl: () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseKey: () => required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  siteUrl: () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

/**
 * true, wenn Supabase konfiguriert ist. Ohne Backend (z. B. reine
 * Frontend-Vorschau) bleiben die öffentlichen Seiten erreichbar; Aktionen,
 * die das Backend brauchen, melden einen verständlichen Hinweis.
 */
export function isBackendConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
}

export const BACKEND_MISSING_MESSAGE =
  "Das Backend ist in dieser Vorschau noch nicht verbunden. Anmelden, Registrieren und Speichern sind daher nicht möglich.";
