import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { ImportWizard } from "./import-wizard";

export const metadata: Metadata = { title: "Leistungen importieren" };

export default async function ImportPage() {
  const { supabase, settings } = await requireCompany();
  const { data } = await supabase.from("services").select("name");
  return (
    <>
      <PageHeader title="Leistungen aus CSV importieren" />
      <ImportWizard existingNames={(data ?? []).map((s) => s.name)} defaultTaxRate={String(settings.default_tax_rate)} />
    </>
  );
}
