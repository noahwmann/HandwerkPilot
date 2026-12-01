import type { Metadata } from "next";

export const metadata: Metadata = { title: "Impressum" };

export default function ImpressumPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-4 text-2xl font-semibold">Impressum</h1>
      <div className="rounded-md border-2 border-dashed border-destructive p-4 text-destructive" role="alert">
        PLATZHALTER – vor Veröffentlichung durch rechtlich geprüfte Angaben ersetzen (Anbieterkennzeichnung nach § 5 DDG:
        Name, Anschrift, Kontakt, ggf. Register, USt-IdNr., Verantwortlicher für Inhalte).
      </div>
    </div>
  );
}
