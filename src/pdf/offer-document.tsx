import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatDecimalDe } from "@/core/decimal";
import { formatCents } from "@/core/money";
import { formatOfferNumber } from "@/core/offer-status";
import type { OfferSnapshot } from "@/lib/offers";
import { UNIT_LABELS, type Unit } from "@/trades/painting";

/** Standardschrift Helvetica kennt nur WinAnsi; seltene Zeichen ersetzen. */
function t(s: string | null | undefined): string {
  return (s ?? "").replace(/−/g, "-").replace(/[  ]/g, " ");
}

function dateDe(iso: string | null | undefined): string {
  if (!iso) return "–";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 60, paddingHorizontal: 48, fontSize: 9.5, fontFamily: "Helvetica", color: "#1c1917" },
  body: {},
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 28 },
  logo: { maxHeight: 50, maxWidth: 160, objectFit: "contain" },
  companyName: { fontSize: 13, fontFamily: "Helvetica-Bold" },
  small: { fontSize: 8, color: "#57534e" },
  senderLine: { fontSize: 7, color: "#57534e", marginBottom: 4, textDecoration: "underline" },
  addressBlock: { width: 250, minHeight: 80 },
  meta: { width: 180 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  title: { fontSize: 14, fontFamily: "Helvetica-Bold", marginTop: 20, marginBottom: 8 },
  table: { marginTop: 12 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#1c1917", paddingBottom: 3, fontFamily: "Helvetica-Bold" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#d6d3d1", paddingVertical: 4 },
  cPos: { width: 26 },
  cDesc: { flex: 1, paddingRight: 6 },
  cQty: { width: 58, textAlign: "right" },
  cUnit: { width: 46, paddingLeft: 4 },
  cPrice: { width: 62, textAlign: "right" },
  cTotal: { width: 70, textAlign: "right" },
  totals: { marginTop: 10, marginLeft: "auto", width: 230 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 1.5 },
  grand: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderColor: "#1c1917", marginTop: 3, paddingTop: 3, fontFamily: "Helvetica-Bold" },
  note: { marginTop: 14 },
  hint: { marginTop: 10, padding: 6, backgroundColor: "#fef3c7", fontSize: 8.5 },
  footer: { position: "absolute", bottom: 24, left: 48, right: 48, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: "#57534e", borderTopWidth: 0.5, borderTopColor: "#d6d3d1", borderTopStyle: "solid", paddingTop: 4 },
  watermark: { position: "absolute", top: 330, left: 70, fontSize: 90, color: "#dc2626", opacity: 0.12, transform: "rotate(-35deg)", fontFamily: "Helvetica-Bold" },
});

export function OfferDocument({ snapshot, logo }: { snapshot: OfferSnapshot; logo: Buffer | null }) {
  const c = snapshot.company;
  const cust = snapshot.customer;
  const number = snapshot.offer_number ? formatOfferNumber(snapshot.offer_number) : "Entwurf";
  const discount = snapshot.totals.discount_cents > 0;
  const addressLine = [c.name, c.street, [c.postal_code, c.city].filter(Boolean).join(" ")].filter(Boolean).join(" · ");

  return (
    <Document title={`Angebot ${number}`} author={t(c.name)} creator="AngebotsPilot" language="de">
      <Page size="A4" style={s.page} wrap>
        <View style={s.body}>
        {snapshot.draft && (
          <Text style={s.watermark} fixed>
            ENTWURF
          </Text>
        )}
        <View style={s.header}>
          <View>
            {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image hat kein alt */}
            {logo ? <Image src={logo} style={s.logo} /> : <Text style={s.companyName}>{t(c.name)}</Text>}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            {logo && <Text style={s.companyName}>{t(c.name)}</Text>}
            {c.owner_name && <Text style={s.small}>Inh. {t(c.owner_name)}</Text>}
            {c.street && <Text style={s.small}>{t(c.street)}</Text>}
            {(c.postal_code || c.city) && <Text style={s.small}>{t([c.postal_code, c.city].filter(Boolean).join(" "))}</Text>}
            {c.phone && <Text style={s.small}>Tel. {t(c.phone)}</Text>}
            {c.email && <Text style={s.small}>{t(c.email)}</Text>}
            {c.website && <Text style={s.small}>{t(c.website)}</Text>}
          </View>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={s.addressBlock}>
            <Text style={s.senderLine}>{t(addressLine)}</Text>
            {cust ? (
              <>
                {cust.company_name && <Text>{t(cust.company_name)}</Text>}
                <Text>{t(cust.name)}</Text>
                {cust.street && <Text>{t(cust.street)}</Text>}
                {(cust.postal_code || cust.city) && <Text>{t([cust.postal_code, cust.city].filter(Boolean).join(" "))}</Text>}
              </>
            ) : (
              <Text>Kein Kunde zugeordnet</Text>
            )}
          </View>
          <View style={s.meta}>
            <View style={s.metaRow}>
              <Text>Angebotsnr.:</Text>
              <Text>{number}</Text>
            </View>
            {snapshot.version_number && snapshot.version_number > 1 && (
              <View style={s.metaRow}>
                <Text>Version:</Text>
                <Text>{snapshot.version_number}</Text>
              </View>
            )}
            <View style={s.metaRow}>
              <Text>Datum:</Text>
              <Text>{dateDe(snapshot.approved_at ?? snapshot.created_on)}</Text>
            </View>
            <View style={s.metaRow}>
              <Text>Gültig bis:</Text>
              <Text>{dateDe(snapshot.offer.valid_until)}</Text>
            </View>
          </View>
        </View>

        <Text style={s.title}>{t(snapshot.offer.title)}</Text>
        {snapshot.offer.description && <Text>{t(snapshot.offer.description)}</Text>}

        <View style={s.table}>
          <View style={s.th} fixed>
            <Text style={s.cPos}>Pos.</Text>
            <Text style={s.cDesc}>Leistung</Text>
            <Text style={s.cQty}>Menge</Text>
            <Text style={s.cUnit}>Einh.</Text>
            <Text style={s.cPrice}>EP netto</Text>
            <Text style={s.cTotal}>GP netto</Text>
          </View>
          {snapshot.lines.map((l) => (
            <View key={l.position} style={s.tr} wrap={false}>
              <Text style={s.cPos}>{l.position}</Text>
              <View style={s.cDesc}>
                <Text>{t(l.description)}</Text>
                {l.room && <Text style={s.small}>{t(l.room)}</Text>}
                {l.estimated && <Text style={s.small}>Menge auf Grundlage geschätzter Maße</Text>}
              </View>
              <Text style={s.cQty}>{formatDecimalDe(l.quantity)}</Text>
              <Text style={s.cUnit}>{UNIT_LABELS[l.unit as Unit] ?? l.unit}</Text>
              <Text style={s.cPrice}>{formatCents(l.unit_price_cents)}</Text>
              <Text style={s.cTotal}>{formatCents(l.net_cents)}</Text>
            </View>
          ))}
        </View>

        <View style={s.totals} wrap={false}>
          {discount && (
            <>
              <View style={s.totalRow}>
                <Text>Summe netto</Text>
                <Text>{formatCents(snapshot.totals.net_before_discount_cents)}</Text>
              </View>
              <View style={s.totalRow}>
                <Text>Rabatt {formatDecimalDe(snapshot.offer.discount_percent)} %</Text>
                <Text>-{formatCents(snapshot.totals.discount_cents)}</Text>
              </View>
            </>
          )}
          <View style={s.totalRow}>
            <Text>Nettobetrag</Text>
            <Text>{formatCents(snapshot.totals.net_cents)}</Text>
          </View>
          {!snapshot.settings.small_business &&
            snapshot.totals.tax_groups.map((g) => (
              <View key={g.rate} style={s.totalRow}>
                <Text>zzgl. USt. {formatDecimalDe(g.rate, 0)} % auf {formatCents(g.net_cents)}</Text>
                <Text>{formatCents(g.tax_cents)}</Text>
              </View>
            ))}
          <View style={s.grand}>
            <Text>Gesamtbetrag</Text>
            <Text>{formatCents(snapshot.totals.gross_cents)}</Text>
          </View>
        </View>

        {snapshot.draft && !snapshot.totals.complete && (
          <Text style={s.hint}>Entwurf unvollständig: Offene Positionen sind in der Summe nicht enthalten.</Text>
        )}
        {snapshot.estimated_basis && (
          <Text style={s.hint}>
            Hinweis: Einzelne Mengen beruhen auf geschätzten Maßen. Abgerechnet wird nach tatsächlichem Aufmaß.
          </Text>
        )}
        {snapshot.settings.small_business && snapshot.settings.small_business_note && (
          <Text style={s.note}>{t(snapshot.settings.small_business_note)}</Text>
        )}
        {snapshot.settings.payment_terms && <Text style={s.note}>{t(snapshot.settings.payment_terms)}</Text>}
        <Text style={s.note}>An dieses Angebot halten wir uns bis zum {dateDe(snapshot.offer.valid_until)} gebunden.</Text>
        </View>

        <View style={s.footer} fixed>
          <Text>
            {t([c.name, c.tax_number ? `St.-Nr. ${c.tax_number}` : null, c.vat_id ? `USt-IdNr. ${c.vat_id}` : null].filter(Boolean).join(" · "))}
          </Text>
          <Text>{t([c.bank_name, c.iban ? `IBAN ${c.iban}` : null, c.bic ? `BIC ${c.bic}` : null].filter(Boolean).join(" · "))}</Text>
          <Text render={({ pageNumber, totalPages }) => `Seite ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderOfferPdf(snapshot: OfferSnapshot, logo: Buffer | null): Promise<Buffer> {
  return renderToBuffer(<OfferDocument snapshot={snapshot} logo={logo} />);
}
