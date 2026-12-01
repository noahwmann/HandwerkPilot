import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { removeLogo } from "./actions";
import { CompanyForm, LogoForm, SettingsForm } from "./settings-forms";

export const metadata: Metadata = { title: "Einstellungen" };

export default async function SettingsPage() {
  const { supabase, company, settings } = await requireCompany();
  let logoUrl: string | null = null;
  if (company.logo_path) {
    const { data } = await supabase.storage.from("logos").createSignedUrl(company.logo_path, 300);
    logoUrl = data?.signedUrl ?? null;
  }
  return (
    <>
      <PageHeader title="Einstellungen" actions={<Link className="text-sm text-primary hover:underline" href="/app/settings/account">Daten und Konto</Link>} />
      <div className="space-y-6">
        <CompanyForm company={company} />
        <Card>
          <CardHeader>
            <CardTitle>Logo</CardTitle>
            <CardDescription>PNG oder JPEG, höchstens 2 MB. Wird privat gespeichert.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {logoUrl && (
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- kurzlebige signierte URL */}
                <img src={logoUrl} alt="Aktuelles Logo" className="max-h-16 max-w-48 object-contain" />
                <form action={removeLogo}>
                  <Button variant="ghost" size="sm">Entfernen</Button>
                </form>
              </div>
            )}
            <LogoForm />
          </CardContent>
        </Card>
        <SettingsForm settings={settings} />
      </div>
    </>
  );
}
