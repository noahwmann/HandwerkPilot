import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { buttonVariants } from "@/components/ui/button";
import { requireCompany } from "@/lib/auth";
import { createOffer } from "../actions";

export const metadata: Metadata = { title: "Neues Angebot" };

export default async function NewOfferPage() {
  const { supabase } = await requireCompany();
  const { data: customers } = await supabase.from("customers").select("id, name, company_name").order("name");
  return (
    <>
      <PageHeader title="Neues Angebot" />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Aus Kundenanfrage</CardTitle>
            <CardDescription>
              Anfragetext (E-Mail, Nachricht) einfügen. Die KI erkennt Arbeiten und genannte Angaben mit Beleg. Du prüfst und übernimmst.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/app/requests/new" className={buttonVariants()}>Anfrage analysieren</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Manuell</CardTitle>
            <CardDescription>Räume, Maße und Positionen selbst erfassen – funktioniert vollständig ohne KI.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={createOffer} className="space-y-4">
              <Field label="Kunde (optional)" htmlFor="customer_id">
                <Select id="customer_id" name="customer_id" defaultValue="">
                  <option value="">– später wählen –</option>
                  {(customers ?? []).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}{c.company_name ? ` (${c.company_name})` : ""}</option>
                  ))}
                </Select>
              </Field>
              <SubmitButton variant="outline">Leeres Angebot anlegen</SubmitButton>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
