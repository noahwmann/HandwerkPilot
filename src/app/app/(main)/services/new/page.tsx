import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "Neue Leistung" };

export default async function NewServicePage() {
  const { settings } = await requireCompany();
  return (
    <>
      <PageHeader title="Neue Leistung" />
      <Card>
        <CardContent className="pt-5">
          <ServiceForm defaultTaxRate={String(settings.default_tax_rate)} />
        </CardContent>
      </Card>
    </>
  );
}
