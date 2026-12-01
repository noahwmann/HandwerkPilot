import { describe, expect, it } from "vitest";
import { analysisSchema, type Analysis } from "@/ai/schema";
import { fakeAnalyze } from "@/ai/fake-adapter";
import { guardAnalysis, evidenceInText } from "@/ai/guard";
import { FIXTURES } from "../ai/fixtures";
import { scoreFixture, summarize } from "../ai/evaluate";

const empty: Analysis = {
  customer: { name: null, email: null, phone: null, address: null },
  rooms: [], tasks: [], notes: [], color_mentioned: false, missing_info: [], questions: [],
};

describe("KI-Schema", () => {
  it("ist strikt und enthält keine Preisfelder", () => {
    expect(analysisSchema.safeParse(empty).success).toBe(true);
    expect(analysisSchema.safeParse({ ...empty, price_cents: 100 }).success).toBe(false);
    expect(
      analysisSchema.safeParse({ ...empty, tasks: [{ task_key: "wall_paint", description: "x", room_names: [], evidence: "x", unit_price: 9 }] }).success,
    ).toBe(false);
    expect(analysisSchema.safeParse({ ...empty, tasks: [{ task_key: "fassade", description: "x", room_names: [], evidence: "x" }] }).success).toBe(false);
  });
});

describe("Prüfung der KI-Ausgabe", () => {
  const text = "Wohnzimmer 5 x 4 m streichen.";

  it("verwirft Maße ohne Beleg im Text (erfundene Werte)", () => {
    const review = guardAnalysis(
      {
        ...empty,
        rooms: [{
          name: "Wohnzimmer", evidence: "Wohnzimmer 5 x 4 m",
          length: { value: "5", evidence: "5 x 4 m" },
          width: { value: "4", evidence: "5 x 4 m" },
          height: { value: "2,5", evidence: "Höhe 2,5 m" }, // erfunden
          floor_area_m2: null,
        }],
      },
      text,
    );
    expect(review.rooms[0].length?.value).toBe("5");
    expect(review.rooms[0].height).toBeNull();
    expect(review.rejected.join()).toMatch(/Höhe/);
  });

  it("verwirft Zahlen, die nicht im Beleg stehen", () => {
    const review = guardAnalysis(
      { ...empty, rooms: [{ name: "Wohnzimmer", evidence: "Wohnzimmer", length: { value: "7", evidence: "5 x 4 m" }, width: null, height: null, floor_area_m2: null }] },
      text,
    );
    expect(review.rooms[0].length).toBeNull();
  });

  it("verwirft Arbeiten ohne Beleg", () => {
    const review = guardAnalysis({ ...empty, tasks: [{ task_key: "ceiling_paint", description: "Decke", room_names: [], evidence: "Decke streichen" }] }, text);
    expect(review.tasks).toEqual([]);
  });

  it("ergänzt Pflichtfragen aus dem Malermodul", () => {
    const review = guardAnalysis(
      { ...empty, rooms: [{ name: "Wohnzimmer", evidence: "Wohnzimmer 5 x 4 m", length: { value: "5", evidence: "5 x 4 m" }, width: { value: "4", evidence: "5 x 4 m" }, height: null, floor_area_m2: null }], tasks: [{ task_key: "wall_paint", description: "Wände", room_names: ["Wohnzimmer"], evidence: "Wohnzimmer 5 x 4 m streichen" }] },
      text,
    );
    expect(review.questions[0].priority).toBe(1);
    expect(review.questions.map((q) => q.text).join()).toMatch(/Raumhöhe/);
    expect(review.questions.map((q) => q.text).join()).toMatch(/Farbton/);
  });

  it("vergleicht Belege unabhängig von Leerraum und Großschreibung", () => {
    expect(evidenceInText("wohnzimmer  5 x 4", "Wohnzimmer 5 x 4 m")).toBe(true);
    expect(evidenceInText("Küche", "Wohnzimmer")).toBe(false);
  });
});

describe("30 Testanfragen (Fake-Adapter)", () => {
  it("erzeugt keine erfundenen Maße und keine Preise; Trefferquote wird berichtet", () => {
    const scores = FIXTURES.map((f) => {
      const raw = fakeAnalyze(f.text);
      expect(analysisSchema.safeParse(raw).success).toBe(true);
      return scoreFixture(f, raw, guardAnalysis(raw, f.text));
    });
    const summary = summarize(scores);
    console.log("Trefferquote je Arbeit (Fake-Adapter):", JSON.stringify(summary.perTask));
    expect(FIXTURES).toHaveLength(30);
    expect(summary.fabricatedMeasures).toEqual([]);
    expect(summary.priceLeaks).toEqual([]);
  });

  it("Grundfläche wird nie zur Wandfläche (Fall „35 m² Wohnzimmer“)", () => {
    const f = FIXTURES.find((x) => x.id === "03")!;
    const review = guardAnalysis(fakeAnalyze(f.text), f.text);
    const room = review.rooms.find((r) => r.name === "Wohnzimmer")!;
    expect(room.floorArea?.value).toBe("35");
    expect(room.length).toBeNull();
    expect(room.width).toBeNull();
    expect(room.height).toBeNull();
  });
});
