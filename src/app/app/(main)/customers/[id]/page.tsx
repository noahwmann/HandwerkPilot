import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { STATUS_LABELS, formatOfferNumber, type OfferStatus } from "@/core/offer-status";
import { CustomerForm, DeleteCustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Kunde" };

export default async function CustomerPage({ params }: PageProps<"/app/customers/[id]">) {
  const { id } = await params;
  const { supabase } = await requireCompany();
  const { data: customer } = await supabase.from("customers").select("*").eq("id", id).maybeSingle();
  if (!customer) notFound();
  const { data: offers } = await supabase
    .from("offers")
    .select("id, title, status, offer_number, updated_at")
    .eq("customer_id", id)
    .order("updated_at", { ascending: false });

  return (
    <>
      <PageHeader title={customer.name} description={customer.company_name ?? undefined} />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <CustomerForm customer={customer} />
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Angebote</CardTitle>
            </CardHeader>
            <CardContent>
              {offers?.length ? (
                <ul className="space-y-2 text-sm">
                  {offers.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-2">
                      <Link className="text-primary hover:underline" href={`/app/offers/${o.id}`}>
                        {o.offer_number ? formatOfferNumber(o.offer_number) : "Entwurf"} · {o.title}
                      </Link>
                      <Badge variant="muted">{STATUS_LABELS[o.status as OfferStatus]}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Noch keine Angebote.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Löschen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Nur Kunden ohne Angebote können gelöscht werden. Freigegebene Versionen enthalten eine Kopie der Kundendaten und bleiben erhalten.</p>
              <DeleteCustomerForm id={customer.id} />
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
