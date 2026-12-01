import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { OFFER_STATUSES, STATUS_LABELS, formatOfferNumber, type OfferStatus } from "@/core/offer-status";

export const metadata: Metadata = { title: "Übersicht" };

export default async function DashboardPage() {
  const { supabase, settings } = await requireCompany();
  // Löschfrist für Anfragetexte bei jedem Aufruf anwenden (zusätzlich zu einem geplanten Job im Betrieb)
  await supabase.rpc("purge_expired_ai_requests");

  const [counts, { data: recent }, { count: servicesWithoutPrice }] = await Promise.all([
    Promise.all(
      OFFER_STATUSES.map(async (s) => {
        const { count } = await supabase.from("offers").select("id", { count: "exact", head: true }).eq("status", s);
        return [s, count ?? 0] as const;
      }),
    ),
    supabase.from("offers").select("id, title, status, offer_number, updated_at, customers(name)").order("updated_at", { ascending: false }).limit(5),
    supabase.from("services").select("id", { count: "exact", head: true }).eq("active", true).is("net_price_cents", null),
  ]);

  return (
    <>
      <PageHeader title="Übersicht" actions={<Link href="/app/offers/new" className={buttonVariants({ size: "lg" })}>Neues Angebot</Link>} />
      {settings.opening_rule === null && (
        <Alert variant="warning" className="mb-4">
          Abzugsregel für Öffnungen fehlt. <Link className="underline" href="/app/settings">Jetzt einrichten</Link>
        </Alert>
      )}
      {!!servicesWithoutPrice && (
        <Alert variant="warning" className="mb-4">
          {servicesWithoutPrice} Leistung(en) ohne Preis. <Link className="underline" href="/app/services">Preise eintragen</Link>
        </Alert>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {counts.map(([s, n]) => (
          <Link key={s} href={`/app/offers?status=${s}`} className="rounded-lg border border-border p-4 hover:bg-muted/50">
            <div className="text-2xl font-semibold tabular-nums">{n}</div>
            <div className="text-sm text-muted-foreground">{STATUS_LABELS[s]}</div>
          </Link>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Letzte Angebote</CardTitle>
        </CardHeader>
        <CardContent>
          {!recent?.length ? (
            <EmptyState title="Noch keine Angebote">
              <Link className="text-primary hover:underline" href="/app/offers/new">Erstes Angebot erstellen</Link>
            </EmptyState>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {recent.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 py-2">
                  <Link className="hover:underline" href={`/app/offers/${o.id}`}>
                    {o.offer_number ? formatOfferNumber(o.offer_number) : "Entwurf"} · {o.title}
                    <span className="text-muted-foreground"> · {(o.customers as { name: string } | null)?.name ?? "kein Kunde"}</span>
                  </Link>
                  <Badge variant="muted">{STATUS_LABELS[o.status as OfferStatus]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
