import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/misc";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Neuer Kunde" };

export default async function NewCustomerPage({ searchParams }: PageProps<"/app/customers/new">) {
  const sp = await searchParams;
  const returnTo = typeof sp.returnTo === "string" ? sp.returnTo : undefined;
  return (
    <>
      <PageHeader title="Neuer Kunde" />
      <Card>
        <CardContent className="pt-5">
          <CustomerForm returnTo={returnTo} />
        </CardContent>
      </Card>
    </>
  );
}
