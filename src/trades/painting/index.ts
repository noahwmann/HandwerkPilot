import type { AreaKind } from "./measurements";

export * from "./measurements";

export const TRADE = "painting" as const;

/** Fixed list of task keys the AI may return (docs/PLAN.md „KI-Grenzen“). */
export const TASK_KEYS = ["wall_paint", "ceiling_paint", "priming", "crack_filling", "other"] as const;
export type TaskKey = (typeof TASK_KEYS)[number];

export const TASK_LABELS: Record<TaskKey, string> = {
  wall_paint: "Wände streichen",
  ceiling_paint: "Decke streichen",
  priming: "Grundierung",
  crack_filling: "Rissspachtelung",
  other: "Sonstiges",
};

/**
 * Which area a task is calculated on. Crack filling and "other" are always
 * manual: quantity and unit are entered by the user.
 */
export const TASK_AREA: Record<TaskKey, AreaKind | null> = {
  wall_paint: "wall",
  ceiling_paint: "ceiling",
  priming: "wall",
  crack_filling: null,
  other: null,
};

export const UNITS = ["m2", "lfm", "stk", "h", "psch"] as const;
export type Unit = (typeof UNITS)[number];
export const UNIT_LABELS: Record<Unit, string> = {
  m2: "m²",
  lfm: "lfm",
  stk: "Stück",
  h: "Std.",
  psch: "Pauschale",
};

export function parseUnit(input: string): Unit | null {
  const s = input.trim().toLowerCase().replace("²", "2").replace(/\.$/, "");
  const map: Record<string, Unit> = {
    m2: "m2", qm: "m2", "m^2": "m2",
    lfm: "lfm", lm: "lfm", m: "lfm",
    stk: "stk", stück: "stk", stueck: "stk", st: "stk",
    h: "h", std: "h", stunde: "h", stunden: "h",
    psch: "psch", pauschal: "psch", pauschale: "psch", pa: "psch",
  };
  return map[s] ?? null;
}

/**
 * Starter template for painters. Deliberately WITHOUT prices: every company
 * enters its own prices before they can be used in an approved offer.
 */
export const PAINTING_TEMPLATE: Array<{
  name: string;
  description: string;
  unit: Unit;
  taskKey: TaskKey | null;
}> = [
  { name: "Wandflächen streichen", description: "Wandflächen mit Dispersionsfarbe zweimal deckend streichen, inkl. Material", unit: "m2", taskKey: "wall_paint" },
  { name: "Deckenflächen streichen", description: "Deckenflächen mit Dispersionsfarbe zweimal deckend streichen, inkl. Material", unit: "m2", taskKey: "ceiling_paint" },
  { name: "Grundierung", description: "Untergrund mit Tiefgrund grundieren", unit: "m2", taskKey: "priming" },
  { name: "Risse spachteln", description: "Risse ausarbeiten und spachteln", unit: "lfm", taskKey: "crack_filling" },
  { name: "Abdeckarbeiten", description: "Böden und Einrichtung abdecken, Abkleben", unit: "psch", taskKey: null },
  { name: "Laibungen streichen", description: "Fenster- und Türlaibungen streichen", unit: "lfm", taskKey: null },
  { name: "Anfahrt", description: "Anfahrt und Baustelleneinrichtung", unit: "psch", taskKey: null },
  { name: "Stundenlohn", description: "Zusätzliche Arbeiten nach Aufwand", unit: "h", taskKey: "other" },
];

/**
 * Mandatory questions. They come from the trade module, even when the AI
 * misses them (docs/PLAN.md „KI-Grenzen“).
 */
export interface RequiredQuestion {
  priority: 1 | 2 | 3;
  text: string;
}

export function requiredQuestions(input: {
  rooms: Array<{ name: string; length: string | null; width: string | null; height: string | null }>;
  taskKeys: TaskKey[];
  hasColorInfo: boolean;
}): RequiredQuestion[] {
  const qs: RequiredQuestion[] = [];
  const needsWalls = input.taskKeys.some((k) => TASK_AREA[k] === "wall");
  const needsCeiling = input.taskKeys.includes("ceiling_paint");

  if (input.rooms.length === 0 && (needsWalls || needsCeiling)) {
    qs.push({ priority: 1, text: "Um welche Räume geht es, und wie lang, breit und hoch sind sie jeweils?" });
  }
  for (const r of input.rooms) {
    const missing: string[] = [];
    if (!r.length) missing.push("Länge");
    if (!r.width) missing.push("Breite");
    if (needsWalls && !r.height) missing.push("Raumhöhe");
    if (missing.length) {
      qs.push({ priority: 1, text: `${r.name}: Wie sind ${missing.join(", ")} (in Metern)?` });
    }
  }
  if (needsWalls) {
    qs.push({ priority: 2, text: "Wie viele Türen und Fenster gibt es je Raum, und wie groß sind sie ungefähr?" });
  }
  if (!input.hasColorInfo) {
    qs.push({ priority: 2, text: "Welcher Farbton ist gewünscht (z. B. weiß oder ein bestimmter Farbton)?" });
  }
  qs.push({ priority: 2, text: "In welchem Zustand sind Wände und Decken (Risse, Tapete, Altanstrich, Flecken)?" });
  qs.push({ priority: 3, text: "Werden die Räume leer geräumt, oder müssen Möbel abgedeckt oder gerückt werden?" });
  qs.push({ priority: 3, text: "Gibt es einen Wunschtermin oder Zeitraum für die Arbeiten?" });
  return qs;
}
