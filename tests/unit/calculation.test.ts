import { describe, expect, it } from "vitest";
import { calculateOffer, type LineInput } from "@/core/calculation";
import { parseDecimal, formatDecimalDe } from "@/core/decimal";
import { formatCents, parseEuroToCents } from "@/core/money";
import { wallArea, ceilingArea, type Room } from "@/trades/painting";

const base = (o: Partial<LineInput> = {}): LineInput => ({
  id: Math.random().toString(),
  description: "x",
  quantity: "1",
  unit: "m2",
  unitPriceCents: 100,
  taxRate: "19",
  confirmed: true,
  ...o,
});

describe("Rundung", () => {
  it("rundet Mengen kaufmännisch auf 2 Stellen vor der Preisberechnung", () => {
    // 1,005 → 1,01 (half up), × 1000 ct = 1010 ct
    const t = calculateOffer({ lines: [base({ quantity: "1.005", unitPriceCents: 1000 })], discountPercent: null, smallBusiness: false });
    expect(t.lines[0].quantity).toBe("1.01");
    expect(t.netCents).toBe(1010);
  });

  it("rundet das Positionsnetto auf Cent", () => {
    // 3,33 × 333 ct = 1108,89 → 1109
    const t = calculateOffer({ lines: [base({ quantity: "3.33", unitPriceCents: 333 })], discountPercent: null, smallBusiness: false });
    expect(t.netCents).toBe(1109);
  });

  it("nutzt keine Float-Arithmetik (0,1 + 0,2)", () => {
    const t = calculateOffer({
      lines: [base({ quantity: "0.1", unitPriceCents: 1000 }), base({ quantity: "0.2", unitPriceCents: 1000 })],
      discountPercent: null,
      smallBusiness: false,
    });
    expect(t.netCents).toBe(300);
  });

  it("Rundungsgrenze x,xx5 bei Cent", () => {
    // 0,5 × 1 ct = 0,5 → 1 ct
    const t = calculateOffer({ lines: [base({ quantity: "0.5", unitPriceCents: 1 })], discountPercent: null, smallBusiness: false });
    expect(t.netCents).toBe(1);
  });
});

describe("Steuer", () => {
  it("berechnet gemischte Steuersätze je Satz auf die Nettosumme", () => {
    const t = calculateOffer({
      lines: [
        base({ quantity: "1", unitPriceCents: 1005, taxRate: "19" }),
        base({ quantity: "1", unitPriceCents: 1005, taxRate: "19" }),
        base({ quantity: "1", unitPriceCents: 999, taxRate: "7" }),
      ],
      discountPercent: null,
      smallBusiness: false,
    });
    // 19 %: 2010 × 0,19 = 381,9 → 382; 7 %: 999 × 0,07 = 69,93 → 70
    expect(t.taxGroups).toEqual([
      { rate: "19", netCents: 2010, taxCents: 382 },
      { rate: "7", netCents: 999, taxCents: 70 },
    ]);
    expect(t.taxCents).toBe(452);
    expect(t.grossCents).toBe(3009 + 452);
  });

  it("Kleinunternehmer: keine Steuer, Steuersatz nicht erforderlich", () => {
    const t = calculateOffer({ lines: [base({ quantity: "60", unitPriceCents: 850, taxRate: null })], discountPercent: null, smallBusiness: true });
    expect(t.complete).toBe(true);
    expect(t.taxCents).toBe(0);
    expect(t.taxGroups).toEqual([]);
    expect(t.grossCents).toBe(51000);
  });

  it("Steuersatz fehlt → Position offen", () => {
    const t = calculateOffer({ lines: [base({ taxRate: null })], discountPercent: null, smallBusiness: false });
    expect(t.complete).toBe(false);
    expect(t.lines[0].openReasons).toContain("Steuersatz fehlt");
  });
});

describe("Rabatt", () => {
  it("zieht den Prozentsatz je Position auf Cent gerundet vor der Steuer ab", () => {
    // 51000 × 10 % = 5100; 333 × 10 % = 33,3 → 33
    const t = calculateOffer({
      lines: [base({ quantity: "60", unitPriceCents: 850 }), base({ quantity: "1", unitPriceCents: 333 })],
      discountPercent: "10",
      smallBusiness: false,
    });
    expect(t.discountCents).toBe(5133);
    expect(t.netCents).toBe(51333 - 5133);
    expect(t.taxCents).toBe(Math.round(46200 * 0.19));
  });

  it("lehnt Rabatt außerhalb 0–100 % ab", () => {
    expect(() => calculateOffer({ lines: [base()], discountPercent: "120", smallBusiness: false })).toThrow();
    expect(() => calculateOffer({ lines: [base()], discountPercent: "-1", smallBusiness: false })).toThrow();
  });
});

describe("offene Positionen", () => {
  it("unbestätigte Menge geht nicht in die Summe ein", () => {
    const t = calculateOffer({ lines: [base({ confirmed: false, quantity: "10" })], discountPercent: null, smallBusiness: false });
    expect(t.complete).toBe(false);
    expect(t.netCents).toBe(0);
    expect(t.lines[0].openReasons).toEqual(["Menge nicht bestätigt"]);
    // Vorschau des Positionswerts bleibt sichtbar
    expect(t.lines[0].netCents).toBe(1000);
  });

  it("leeres Angebot ist nicht vollständig", () => {
    expect(calculateOffer({ lines: [], discountPercent: null, smallBusiness: false }).complete).toBe(false);
  });

  it("Menge 0 oder negativ ist offen", () => {
    const t = calculateOffer({ lines: [base({ quantity: "0" }), base({ quantity: "-2" })], discountPercent: null, smallBusiness: false });
    expect(t.lines.every((l) => !l.complete)).toBe(true);
  });
});

describe("Maße", () => {
  const room = (h: string | null, l = "7", w = "5"): Room => ({
    name: "Raum",
    length: { value: l, source: "measured" },
    width: { value: w, source: "measured" },
    height: { value: h, source: h === null ? "missing" : "measured" },
    openings: [],
  });

  it("Maße null oder negativ sind Fehler bzw. fehlend", () => {
    const zero = wallArea(room("0"), { mode: "all" });
    expect(zero.ok).toBe(false);
    expect(!zero.ok && zero.kind).toBe("error");
    const neg = ceilingArea(room("2.5", "-7"));
    expect(!neg.ok && neg.kind).toBe("error");
    const missing = wallArea(room(null), { mode: "all" });
    expect(!missing.ok && missing.kind).toBe("missing");
  });

  it("Decke braucht keine Höhe", () => {
    expect(ceilingArea(room(null)).ok).toBe(true);
  });

  it("ohne eingerichtete Abzugsregel keine Wandfläche bei Öffnungen", () => {
    const r = room("2.5");
    r.openings = [{ kind: "door", width: "1", height: "2", count: 1 }];
    const res = wallArea(r, null);
    expect(res.ok).toBe(false);
    expect(!res.ok && res.message).toMatch(/Abzugsregel/);
    // Ohne Öffnungen braucht es keine Regel
    expect(wallArea(room("2.5"), null).ok).toBe(true);
  });

  it("Grenzwert: Öffnung genau auf dem Grenzwert wird nicht abgezogen", () => {
    const r = room("2.5");
    r.openings = [{ kind: "window", width: "1.25", height: "2", count: 2 }];
    const res = wallArea(r, { mode: "threshold", thresholdM2: "2.5" });
    expect(res.ok && res.quantity).toBe("60.00");
  });

  it("Anzahl je Öffnung wird berücksichtigt", () => {
    const r = room("2.5");
    r.openings = [{ kind: "window", width: "1", height: "1", count: 3 }];
    expect(wallArea(r, { mode: "all" }).ok && wallArea(r, { mode: "all" })).toMatchObject({ quantity: "57.00" });
  });
});

describe("Eingabeformate", () => {
  it("akzeptiert deutsches Dezimalkomma", () => {
    expect(parseDecimal("7,5")?.toString()).toBe("7.5");
    expect(parseDecimal("1.000,00")).toBeNull();
    expect(parseDecimal("abc")).toBeNull();
    expect(parseEuroToCents("8,50")).toBe(850);
    expect(() => parseEuroToCents("8,505")).toThrow();
    expect(formatCents(60690)).toBe("606,90 €");
    expect(formatCents(123456789)).toBe("1.234.567,89 €");
    expect(formatDecimalDe("1234.5")).toBe("1.234,50");
  });
});
