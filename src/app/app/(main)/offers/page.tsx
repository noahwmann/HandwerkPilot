import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form";
import { Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { todayIso } from "@/lib/offers";
import { OFFER_STATUSES, STATUS_LABELS, formatOfferNumber, isExpired, type OfferStatus } from "@/core/offer-status";

export const metadata: Metadata = { title: "Angebote" };

export default async function OffersPage({ searchParams }: PageProps<"/app/offers">) {
  const { supabase } = await requireCompany();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 100) : "";
  const status = typeof sp.status === "string" && (OFFER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const expiredOnly = sp.status === "expired";

  let query = supabase
    .from("offers")
    .select("id, title, status, offer_number, valid_until, updated_at, customers(name, company_name)")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  if (expiredOnly) query = query.in("status", ["approved", "sent"]).lt("valid_until", todayIso());
  if (q) {
    const clean = q.replace(/[%_\\,()]/g, " ");
    const num = Number(q.replace(/^AN-?/i, ""));
    const { data: custIds } = await supabase.from("customers").select("id").or(`name.ilike.%${clean}%,company_name.ilike.%${clean}%`);
    const ors = [`title.ilike.%${clean}%`];
    if (Number.isInteger(num) && num > 0) ors.push(`offer_number.eq.${num}`);
    if (custIds?.length) ors.push(`customer_id.in.(${custIds.map((c) => c.id).join(",")})`);
    query = query.or(ors.join(","));
  }
  const { data: offers } = await query;
  const today = todayIso();

  return (
    <>
      <PageHeader title="Angebote" actions={<Link href="/app/offers/new" className={buttonVariants()}>Neues Angebot</Link>} />
      <form className="mb-4 flex flex-col gap-2 sm:flex-row" role="search">
        <Input name="q" defaultValue={q} placeholder="Titel, Kunde oder Nummer" aria-label="Angebote suchen" className="sm:max-w-sm" />
        <Select name="status" defaultValue={expiredOnly ? "expired" : status} aria-label="Status filtern" className="sm:w-48">
          <option value="">Alle Status</option>
          {OFFER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          <option value="expired">Abgelaufen</option>
        </Select>
        <button className={buttonVariants({ variant: "outline" })}>Filtern</button>
      </form>
      {!offers?.length ? (
        <EmptyState title={q || status || expiredOnly ? "Keine Treffer" : "Noch keine Angebote"}>
          {q || status || expiredOnly ? "Filter ändern." : <Link className="text-primary hover:underline" href="/app/offers/new">Erstes Angebot erstellen</Link>}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {offers.map((o) => {
            const st = o.status as OfferStatus;
            const cust = o.customers as { name: string; company_name: string | null } | null;
            return (
              <li key={o.id}>
                <Link href={`/app/offers/${o.id}`} className="flex flex-col gap-1 px-4 py-3 hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className="font-medium">{o.offer_number ? formatOfferNumber(o.offer_number) : "Entwurf"}</span> · {o.title}
                    <span className="block text-sm text-muted-foreground">{cust ? cust.name : "kein Kunde"}</span>
                  </span>
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    {isExpired(st, o.valid_until, today) && <Badge variant="warning">abgelaufen</Badge>}
                    <Badge variant={st === "draft" ? "muted" : st === "accepted" ? "success" : st === "rejected" ? "danger" : "default"}>{STATUS_LABELS[st]}</Badge>
                    {new Date(o.updated_at).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" })}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
