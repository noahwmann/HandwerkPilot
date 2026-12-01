import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, Badge, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { evaluateLoaded, loadOffer, openingRuleOf, todayIso } from "@/lib/offers";
import { centsToInput, formatCents } from "@/core/money";
import { STATUS_LABELS, formatOfferNumber, isExpired, type OfferStatus } from "@/core/offer-status";
import type { Unit } from "@/trades/painting";
import { OfferEditor, type EditorItem, type EditorRoom } from "./editor";
import { OfferActions, RegeneratePdf } from "./offer-actions";

export const metadata: Metadata = { title: "Angebot" };

const de = (v: string | null) => (v === null ? "" : v.replace(".", ","));

export default async function OfferPage({ params }: PageProps<"/app/offers/[id]">) {
  const { id } = await params;
  const { supabase, settings } = await requireCompany();
  const loaded = await loadOffer(supabase, id);
  if (!loaded) notFound();
  const { offer } = loaded;
  const status = offer.status as OfferStatus;

  const [{ data: customers }, { data: services }, { data: versions }] = await Promise.all([
    supabase.from("customers").select("id, name, company_name").order("name"),
    supabase.from("services").select("id, name, description, unit, net_price_cents, tax_rate, task_key").eq("active", true).order("name"),
    supabase.from("offer_versions").select("id, version_number, approved_at, pdf_path, snapshot").eq("offer_id", id).order("version_number", { ascending: false }),
  ]);

  const evaluation = evaluateLoaded(loaded, settings);
  const expired = isExpired(status, offer.valid_until, todayIso());

  const rooms: EditorRoom[] = loaded.rooms.map((r) => ({
    id: r.id, name: r.name,
    length: de(r.length), lengthSource: r.lengthSource, lengthConfirmed: r.lengthConfirmed,
    width: de(r.width), widthSource: r.widthSource, widthConfirmed: r.widthConfirmed,
    height: de(r.height), heightSource: r.heightSource, heightConfirmed: r.heightConfirmed,
    openings: r.openings.map((o, i) => ({ key: `${r.id}-${i}`, kind: o.kind, width: de(o.width), height: de(o.height), count: String(o.count) })),
  }));
  const items: EditorItem[] = loaded.items.map((i) => ({
    id: i.id, serviceId: i.serviceId, roomId: i.roomId, areaKind: i.areaKind, description: i.description,
    quantitySource: i.quantitySource, quantity: de(i.quantity),
    quantityReason: i.quantityReason ?? "", unit: i.unit as Unit, price: centsToInput(i.unitPriceCents),
    taxRate: de(i.taxRate), confirmed: i.confirmed,
  }));

  return (
    <>
      <PageHeader
        title={`${offer.offer_number ? formatOfferNumber(offer.offer_number) : "Entwurf"} · ${offer.title}`}
        description={`Zuletzt geändert ${new Date(offer.updated_at).toLocaleString("de-DE", { timeZone: "Europe/Berlin" })}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={status === "draft" ? "muted" : status === "accepted" ? "success" : status === "rejected" ? "danger" : "default"}>{STATUS_LABELS[status]}</Badge>
            {expired && <Badge variant="warning">abgelaufen</Badge>}
          </div>
        }
      />
      <div className="mb-6">
        <OfferActions offerId={id} status={status} canApprove={evaluation.blockers.length === 0} hasVersions={(versions?.length ?? 0) > 0} />
      </div>
      {status !== "draft" && (
        <Alert className="mb-6">
          {status === "accepted"
            ? "Angenommene Angebote können nicht mehr bearbeitet werden. Nutze „Duplizieren“ für ein neues Angebot."
            : "Dieses Angebot ist freigegeben und gesperrt. „Bearbeiten“ macht es wieder zum Entwurf; die freigegebene Version bleibt erhalten."}
        </Alert>
      )}
      {settings.opening_rule === null && (
        <Alert variant="warning" className="mb-6">
          Die Abzugsregel für Öffnungen ist nicht eingerichtet. <Link className="underline" href="/app/settings">Zu den Einstellungen</Link>
        </Alert>
      )}

      <OfferEditor
        key={offer.updated_at}
        offerId={id}
        updatedAt={offer.updated_at}
        readOnly={status !== "draft"}
        header={{
          customerId: offer.customer_id ?? "",
          title: offer.title,
          description: offer.description ?? "",
          validUntil: offer.valid_until ?? "",
          discountPercent: de(String(offer.discount_percent)),
        }}
        rooms={rooms}
        items={items}
        customers={customers ?? []}
        services={(services ?? []).map((s) => ({ ...s, unit: s.unit as Unit }))}
        openingRule={openingRuleOf(settings)}
        smallBusiness={settings.small_business}
        defaultTaxRate={String(settings.default_tax_rate)}
      />

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Freigegebene Versionen</CardTitle>
        </CardHeader>
        <CardContent>
          {!versions?.length ? (
            <p className="text-sm text-muted-foreground">Noch keine Freigabe.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {versions.map((v) => {
                const snap = v.snapshot as { totals?: { gross_cents?: number } };
                return (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span>
                      Version {v.version_number} · {new Date(v.approved_at).toLocaleString("de-DE", { timeZone: "Europe/Berlin" })} ·{" "}
                      {formatCents(snap.totals?.gross_cents ?? null)}
                    </span>
                    {v.pdf_path ? (
                      <a className="text-primary hover:underline" href={`/app/offers/${id}/versions/${v.id}/pdf`}>PDF herunterladen</a>
                    ) : (
                      <RegeneratePdf offerId={id} versionId={v.id} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
