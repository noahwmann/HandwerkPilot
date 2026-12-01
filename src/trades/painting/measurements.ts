import { D, parseDecimal, roundTo, type Dec } from "@/core/decimal";

/**
 * Painting trade: areas for rectangular rooms.
 *
 *   Wand brutto = 2 × (Länge + Breite) × Höhe
 *   Wand netto  = Wand brutto − abzuziehende Öffnungen
 *   Decke       = Länge × Breite
 *
 * The floor area of a room is never used as wall area.
 * Deduction rule is chosen by the company during setup — there is no
 * silent default. Reveals (Laibungen) are only a manual line in V1.
 */

export const MEASURE_SOURCES = ["measured", "customer_statement", "estimated", "missing"] as const;
export type MeasureSource = (typeof MEASURE_SOURCES)[number];

export const SOURCE_LABELS: Record<MeasureSource, string> = {
  measured: "gemessen",
  customer_statement: "Kundenangabe",
  estimated: "geschätzt",
  missing: "fehlt",
};

export interface Measure {
  /** Metres as decimal string, null when missing. */
  value: string | null;
  source: MeasureSource;
  /** For estimated values: the user confirmed this estimate individually. */
  estimateConfirmed?: boolean;
}

export interface Opening {
  kind: "door" | "window" | "other";
  width: string;
  height: string;
  count: number;
}

export interface Room {
  name: string;
  length: Measure;
  width: Measure;
  height: Measure;
  openings: Opening[];
}

export type OpeningRule =
  | { mode: "all" }
  | { mode: "threshold"; thresholdM2: string }
  /** Not configured yet: wall areas with openings cannot be calculated. */
  | null;

export type AreaKind = "wall" | "ceiling";

export type AreaResult =
  | {
      ok: true;
      /** Rounded to 2 places, as string. */
      quantity: string;
      /** Human readable calculation trace (Rechenweg). */
      trace: string;
      /** True when any input value is an estimate. */
      estimated: boolean;
      /** Names of estimated values not yet confirmed by the user. */
      unconfirmedEstimates: string[];
    }
  | { ok: false; kind: "missing"; missing: string[]; message: string }
  | { ok: false; kind: "error"; message: string };

const DIM_LABELS = { length: "Länge", width: "Breite", height: "Höhe" } as const;
type DimKey = keyof typeof DIM_LABELS;

function fmt(d: Dec): string {
  return roundTo(d, 2).toFixed(2).replace(".", ",");
}

function readDims(room: Room, keys: DimKey[]) {
  const missing: string[] = [];
  const errors: string[] = [];
  const values = {} as Record<DimKey, Dec>;
  let estimated = false;
  const unconfirmed: string[] = [];
  for (const key of keys) {
    const m = room[key];
    const d = m.source === "missing" ? null : parseDecimal(m.value);
    if (m.source === "missing" || m.value === null || m.value.trim() === "") {
      missing.push(DIM_LABELS[key]);
      continue;
    }
    if (!d) {
      errors.push(`${DIM_LABELS[key]} ist keine gültige Zahl`);
      continue;
    }
    if (!d.greaterThan(0)) {
      errors.push(`${DIM_LABELS[key]} muss größer als 0 sein`);
      continue;
    }
    if (m.source === "estimated") {
      estimated = true;
      if (!m.estimateConfirmed) unconfirmed.push(`${room.name}: ${DIM_LABELS[key]}`);
    }
    values[key] = d;
  }
  return { missing, errors, values, estimated, unconfirmed };
}

export function openingArea(o: Opening): Dec | null {
  const w = parseDecimal(o.width);
  const h = parseDecimal(o.height);
  if (!w || !h || !w.greaterThan(0) || !h.greaterThan(0)) return null;
  if (!Number.isInteger(o.count) || o.count < 1) return null;
  return w.times(h);
}

export function isDeducted(o: Opening, rule: Exclude<OpeningRule, null>): boolean {
  const area = openingArea(o);
  if (!area) return false;
  if (rule.mode === "all") return true;
  const threshold = parseDecimal(rule.thresholdM2);
  if (!threshold) return false;
  return area.greaterThan(threshold);
}

export function ceilingArea(room: Room): AreaResult {
  const r = readDims(room, ["length", "width"]);
  if (r.errors.length) return { ok: false, kind: "error", message: r.errors.join("; ") };
  if (r.missing.length) {
    return { ok: false, kind: "missing", missing: r.missing, message: `Fehlt: ${r.missing.join(", ")}` };
  }
  const area = r.values.length.times(r.values.width);
  return {
    ok: true,
    quantity: roundTo(area, 2).toFixed(2),
    trace: `Decke ${room.name}: ${fmt(r.values.length)} × ${fmt(r.values.width)} = ${fmt(area)} m²`,
    estimated: r.estimated,
    unconfirmedEstimates: r.unconfirmed,
  };
}

export function wallArea(room: Room, rule: OpeningRule): AreaResult {
  const r = readDims(room, ["length", "width", "height"]);
  if (r.errors.length) return { ok: false, kind: "error", message: r.errors.join("; ") };
  if (r.missing.length) {
    return { ok: false, kind: "missing", missing: r.missing, message: `Fehlt: ${r.missing.join(", ")}` };
  }
  const { length, width, height } = r.values;
  const gross = new D(2).times(length.plus(width)).times(height);
  const lines = [`Wand brutto ${room.name}: 2 × (${fmt(length)} + ${fmt(width)}) × ${fmt(height)} = ${fmt(gross)} m²`];

  let deducted = new D(0);
  if (room.openings.length > 0) {
    if (rule === null) {
      return {
        ok: false,
        kind: "error",
        message: "Abzugsregel für Öffnungen ist nicht eingerichtet (Einstellungen)",
      };
    }
    let total = new D(0);
    for (const o of room.openings) {
      const a = openingArea(o);
      if (!a) return { ok: false, kind: "error", message: "Öffnung mit ungültigen Maßen" };
      const sum = a.times(o.count);
      total = total.plus(sum);
      const label = { door: "Tür", window: "Fenster", other: "Öffnung" }[o.kind];
      if (isDeducted(o, rule)) {
        deducted = deducted.plus(sum);
        lines.push(`− ${o.count} × ${label} ${fmt(parseDecimal(o.width)!)} × ${fmt(parseDecimal(o.height)!)} = ${fmt(sum)} m²`);
      } else {
        lines.push(`  ${o.count} × ${label} ${fmt(a)} m² nicht abgezogen (≤ Grenzwert ${rule.mode === "threshold" ? rule.thresholdM2.replace(".", ",") : ""} m²)`);
      }
    }
    if (total.greaterThanOrEqualTo(gross)) {
      return { ok: false, kind: "error", message: "Eingabefehler: Öffnungen sind größer als die Wandfläche" };
    }
  }
  const net = gross.minus(deducted);
  lines.push(`Wand netto = ${fmt(net)} m²`);
  return {
    ok: true,
    quantity: roundTo(net, 2).toFixed(2),
    trace: lines.join("\n"),
    estimated: r.estimated,
    unconfirmedEstimates: r.unconfirmed,
  };
}

export function areaFor(kind: AreaKind, room: Room, rule: OpeningRule): AreaResult {
  return kind === "wall" ? wallArea(room, rule) : ceilingArea(room);
}
