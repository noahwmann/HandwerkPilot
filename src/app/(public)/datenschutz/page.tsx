import type { Metadata } from "next";

export const metadata: Metadata = { title: "Datenschutz" };

export default function DatenschutzPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-4 text-2xl font-semibold">Datenschutzerklärung</h1>
      <div className="rounded-md border-2 border-dashed border-destructive p-4 text-destructive" role="alert">
        PLATZHALTER – vor Veröffentlichung fachlich prüfen lassen. Zu beschreiben sind u. a.: Verantwortlicher, Hosting
        (Supabase, EU-Region), Anmeldung und Sitzungs-Cookies, Pilot-Anmeldung, Verarbeitung von Kundenanfragen durch einen
        KI-Anbieter (Auftragsverarbeitung, Verarbeitungsort, Speicherdauer, Trainingsnutzung), konfigurierbare Löschfrist
        für Anfragetexte, Aufbewahrung freigegebener Angebote, Betroffenenrechte.
      </div>
    </div>
  );
}
