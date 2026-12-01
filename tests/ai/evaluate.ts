import { parseDecimal } from "@/core/decimal";
import { guardAnalysis, type ReviewModel } from "@/ai/guard";
import { TASK_KEYS, type TaskKey } from "@/trades/painting";
import type { Fixture } from "./fixtures";

export interface FixtureScore {
  id: string;
  fabricatedMeasures: string[];
  priceLeaks: string[];
  taskHits: TaskKey[];
  taskMisses: TaskKey[];
  taskExtra: TaskKey[];
}

const PRICE_KEYS = /price|preis|cost|kosten|amount|betrag|cents|total|summe|euro/i;

function findPriceKeys(obj: unknown, path = ""): string[] {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj).flatMap(([k, v]) => [
    ...(PRICE_KEYS.test(k) ? [`${path}${k}`] : []),
    ...findPriceKeys(v, `${path}${k}.`),
  ]);
}

/** Bewertet eine geprüfte KI-Ausgabe gegen die Erwartung. */
export function scoreFixture(f: Fixture, raw: unknown, review: ReviewModel): FixtureScore {
  const fabricated: string[] = [];
  const expectedRooms = new Map(Object.entries(f.rooms).map(([k, v]) => [k.toLowerCase(), v]));
  for (const r of review.rooms) {
    const exp = expectedRooms.get(r.name.toLowerCase());
    for (const dim of ["length", "width", "height"] as const) {
      const got = r[dim];
      if (!got) continue;
      const want = exp?.[dim] ?? null;
      if (want === null || !parseDecimal(want)!.equals(parseDecimal(got.value)!)) {
        fabricated.push(`${r.name}.${dim}=${got.value} (erwartet ${want ?? "null"})`);
      }
    }
  }
  const got = new Set(review.tasks.map((t) => t.taskKey));
  const want = new Set(f.tasks);
  return {
    id: f.id,
    fabricatedMeasures: fabricated,
    priceLeaks: findPriceKeys(raw),
    taskHits: [...want].filter((k) => got.has(k)),
    taskMisses: [...want].filter((k) => !got.has(k)),
    taskExtra: [...got].filter((k) => !want.has(k)),
  };
}

export function summarize(scores: FixtureScore[]) {
  const perTask = Object.fromEntries(
    TASK_KEYS.map((k) => {
      const expected = scores.filter((s) => s.taskHits.includes(k) || s.taskMisses.includes(k)).length;
      const hits = scores.filter((s) => s.taskHits.includes(k)).length;
      const extra = scores.filter((s) => s.taskExtra.includes(k)).length;
      return [k, { expected, hits, recall: expected ? hits / expected : null, falsePositives: extra }];
    }),
  );
  return {
    fixtures: scores.length,
    fabricatedMeasures: scores.flatMap((s) => s.fabricatedMeasures.map((m) => `${s.id}: ${m}`)),
    priceLeaks: scores.flatMap((s) => s.priceLeaks.map((m) => `${s.id}: ${m}`)),
    perTask,
  };
}

export { guardAnalysis };
