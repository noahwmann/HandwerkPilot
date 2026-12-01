import { describe, expect, it } from "vitest";
import { writeFileSync, mkdirSync } from "node:fs";
import { renderOfferPdf } from "@/pdf/offer-document";
import type { OfferSnapshot } from "@/lib/offers";

export function demoSnapshot(lines: number, draft = false): OfferSnapshot {
  return {
    schema: 1,
    draft: draft || undefined,
    offer_number: draft ? undefined : 7,
    version_number: draft ? undefined : 2,
    approved_at: draft ? undefined : "2026-12-01T10:00:00Z",
    created_on: "2026-12-01",
    company: {
      name: "Malerbetrieb Demo GmbH (Demodaten)", owner_name: "Max Muster", street: "Musterweg 1", postal_code: "12345",
      city: "Musterstadt", phone: "0123 456789", email: "info@example.test", website: null, tax_number: "12/345/67890",
      vat_id: null, bank_name: "Demobank", iban: "DE00 0000 0000 0000 0000 00", bic: null, logo_path: null,
    },
    customer: { name: "Erika Beispiel", company_name: null, street: "Beispielstraße 5", postal_code: "54321", city: "Beispielhausen", email: null, phone: null },
    offer: { title: "Angebot Malerarbeiten Wohnung", description: "Sehr geehrte Frau Beispiel, gerne bieten wir Ihnen folgende Arbeiten an: ".repeat(4), valid_until: "2026-12-31", discount_percent: "5" },
    settings: { small_business: false, small_business_note: null, payment_terms: "Zahlbar innerhalb von 14 Tagen ohne Abzug." },
    lines: Array.from({ length: lines }, (_, i) => ({
      position: i + 1,
      description: `Wandflächen streichen, zweimal deckend mit Dispersionsfarbe, inklusive Abdeck- und Abklebearbeiten sowie Material – Position ${i + 1} mit längerem Beschreibungstext für den Umbruch`,
      room: `Raum ${i + 1}`,
      quantity: "57.25",
      unit: "m2",
      unit_price_cents: 850,
      tax_rate: "19",
      net_cents: 48663,
      trace: "Wand brutto: 2 × (7,00 + 5,00) × 2,50 = 60,00 m²\n− 1 × Fenster",
      estimated: i % 7 === 0,
    })),
    totals: {
      net_before_discount_cents: 48663 * lines, discount_cents: 2433 * lines, net_cents: 46230 * lines,
      tax_groups: [{ rate: "19", net_cents: 46230 * lines, tax_cents: Math.round(46230 * lines * 0.19) }],
      tax_cents: Math.round(46230 * lines * 0.19), gross_cents: 46230 * lines + Math.round(46230 * lines * 0.19), complete: !draft,
    },
    estimated_basis: true,
    open_points: [],
  };
}

describe("PDF", () => {
  it("rendert ein mehrseitiges Angebot mit langen Texten", async () => {
    const buf = await renderOfferPdf(demoSnapshot(40), null);
    expect(buf.subarray(0, 4).toString()).toBe("%PDF");
    const pages = (buf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length;
    expect(pages).toBeGreaterThan(1);
    mkdirSync("test-results", { recursive: true });
    writeFileSync("test-results/angebot-mehrseitig.pdf", buf);
  }, 30000);

  it("rendert die Entwurfsvorschau mit Wasserzeichen", async () => {
    const buf = await renderOfferPdf(demoSnapshot(3, true), null);
    expect(buf.subarray(0, 4).toString()).toBe("%PDF");
    writeFileSync("test-results/angebot-entwurf.pdf", buf);
  }, 30000);
});
