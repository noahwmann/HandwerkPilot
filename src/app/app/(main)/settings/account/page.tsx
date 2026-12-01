import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { requireCompany } from "@/lib/auth";
import { DeleteAccountForm } from "./delete-form";

export const metadata: Metadata = { title: "Daten und Konto" };

export default async function AccountPage() {
  const { company, user, settings } = await requireCompany();
  return (
    <>
      <PageHeader title="Daten und Konto" description={`Angemeldet als ${user.email}`} />
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Datenexport</CardTitle>
            <CardDescription>Alle Daten deines Betriebs. Freigegebene PDFs lädst du je Angebot herunter.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <a className={buttonVariants({ variant: "outline" })} href="/app/export?format=json">Alles (JSON)</a>
            <a className={buttonVariants({ variant: "outline" })} href="/app/export?format=customers.csv">Kunden (CSV)</a>
            <a className={buttonVariants({ variant: "outline" })} href="/app/export?format=services.csv">Leistungen (CSV)</a>
            <a className={buttonVariants({ variant: "outline" })} href="/app/export?format=offers.csv">Angebote (CSV)</a>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Löschregeln</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>Anfragetexte und KI-Ausgaben werden nach {settings.ai_retention_days} Tagen geleert (einstellbar unter Einstellungen).</p>
            <p>Kunden ohne Angebote können gelöscht werden. Kunden mit Angeboten bleiben erhalten, weil freigegebene Versionen eine unveränderliche Kopie der Kundendaten enthalten.</p>
            <Alert variant="warning">Offene Rechtsfrage: Aufbewahrungsfristen für Angebote und Löschanfragen von Endkunden müssen fachlich geklärt werden.</Alert>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Konto löschen</CardTitle>
            <CardDescription>Löscht Betrieb, Kunden, Angebote, Versionen, PDFs, Logo und dein Konto unwiderruflich. Vorher exportieren!</CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteAccountForm companyName={company.name} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
