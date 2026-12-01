import { describe, expect, it } from "vitest";
import { calculateOffer, type LineInput } from "@/core/calculation";
import { ceilingArea, wallArea, type Room } from "@/trades/painting";

// Referenzfälle aus docs/PLAN.md, Abschnitt 5.
// Raum 7,00 × 5,00 × 2,50 m; Wandfarbe 8,50 €/m²; Steuersatz 19 % (Demodaten).

const room = (overrides: Partial<Room> = {}): Room => ({
  name: "Wohnzimmer",
  length: { value: "7.00", source: "measured" },
  width: { value: "5.00", source: "measured" },
  height: { value: "2.50", source: "measured" },
  openings: [],
  ...overrides,
});

const door = { kind: "door" as const, width: "1.00", height: "2.00", count: 1 };
const window = { kind: "window" as const, width: "2.00", height: "1.50", count: 1 };

function line(quantity: string | null, overrides: Partial<LineInput> = {}): LineInput {
  return {
    id: "l1",
    description: "Wandfarbe",
    quantity,
    unit: "m2",
    unitPriceCents: 850,
    taxRate: "19",
    confirmed: true,
    ...overrides,
  };
}

function totals(quantity: string | null, overrides: Partial<LineInput> = {}) {
  return calculateOffer({ lines: [line(quantity, overrides)], discountPercent: null, smallBusiness: false });
}

describe("Referenzfälle", () => {
  it("ohne Öffnungen: 60,00 m²; netto 510,00 €; Steuer 96,90 €; brutto 606,90 €", () => {
    const area = wallArea(room(), { mode: "all" });
    expect(area.ok && area.quantity).toBe("60.00");
    const t = totals(area.ok ? area.quantity : null);
    expect(t.netCents).toBe(51000);
    expect(t.taxCents).toBe(9690);
    expect(t.grossCents).toBe(60690);
    expect(t.complete).toBe(true);
  });

  it("Tür und Fenster, alle abziehen: 55,00 m²; netto 467,50 €", () => {
    const area = wallArea(room({ openings: [door, window] }), { mode: "all" });
    expect(area.ok && area.quantity).toBe("55.00");
    expect(totals(area.ok ? area.quantity : null).netCents).toBe(46750);
  });

  it("gleiche Öffnungen, Grenzwert 2,50 m²: nur Fenster abziehen, 57,00 m²; netto 484,50 €", () => {
    const area = wallArea(room({ openings: [door, window] }), { mode: "threshold", thresholdM2: "2.5" });
    expect(area.ok && area.quantity).toBe("57.00");
    expect(totals(area.ok ? area.quantity : null).netCents).toBe(48450);
  });

  it("Decke: 35,00 m²", () => {
    const area = ceilingArea(room());
    expect(area.ok && area.quantity).toBe("35.00");
  });

  it("nur „35 m² Wohnzimmer“ bekannt: keine Wandfläche; Länge, Breite und Höhe fehlen", () => {
    const missing = { value: null, source: "missing" as const };
    const area = wallArea(room({ length: missing, width: missing, height: missing }), { mode: "all" });
    expect(area.ok).toBe(false);
    if (!area.ok && area.kind === "missing") {
      expect(area.missing).toEqual(["Länge", "Breite", "Höhe"]);
    } else {
      throw new Error("expected missing");
    }
  });

  it("bestätigte 40 m² manuell: netto 340,00 €", () => {
    expect(totals("40").netCents).toBe(34000);
  });

  it("Preis fehlt: Position offen, Freigabe gesperrt", () => {
    const t = totals("60", { unitPriceCents: null });
    expect(t.complete).toBe(false);
    expect(t.lines[0].openReasons).toContain("Preis fehlt");
    expect(t.netCents).toBe(0);
  });

  it("Öffnungen größer als Wandfläche: Eingabefehler", () => {
    const huge = { kind: "other" as const, width: "10", height: "10", count: 1 };
    const area = wallArea(room({ openings: [huge] }), { mode: "all" });
    expect(area.ok).toBe(false);
    expect(!area.ok && area.kind).toBe("error");
    expect(!area.ok && area.message).toMatch(/Eingabefehler/);
  });

  it("Schätzwert unbestätigt: Freigabe gesperrt (Schätzung wird gemeldet)", () => {
    const area = wallArea(room({ height: { value: "2.50", source: "estimated" } }), { mode: "all" });
    expect(area.ok).toBe(true);
    if (area.ok) {
      expect(area.estimated).toBe(true);
      expect(area.unconfirmedEstimates).toEqual(["Wohnzimmer: Höhe"]);
    }
    const confirmed = wallArea(
      room({ height: { value: "2.50", source: "estimated", estimateConfirmed: true } }),
      { mode: "all" },
    );
    expect(confirmed.ok && confirmed.unconfirmedEstimates).toEqual([]);
  });
});
