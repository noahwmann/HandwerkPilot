import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { deleteService } from "../actions";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "Leistung bearbeiten" };

export default async function ServicePage({ params }: PageProps<"/app/services/[id]">) {
  const { id } = await params;
  const { supabase, settings } = await requireCompany();
  const { data: service } = await supabase.from("services").select("*").eq("id", id).maybeSingle();
  if (!service) notFound();
  return (
    <>
      <PageHeader title={service.name} />
      <Card>
        <CardContent className="space-y-6 pt-5">
          <ServiceForm service={service} defaultTaxRate={String(settings.default_tax_rate)} />
          <form action={deleteService} className="border-t border-border pt-4">
            <input type="hidden" name="id" value={service.id} />
            <p className="mb-2 text-sm text-muted-foreground">
              Löschen entfernt nur den Katalogeintrag. Angebote behalten ihre kopierten Positionen.
            </p>
            <Button variant="outline" size="sm">Leistung löschen</Button>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
