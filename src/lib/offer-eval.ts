import { calculateOffer, type LineInput, type OfferTotals } from "@/core/calculation";
import { D, parseDecimal } from "@/core/decimal";
import {
  areaFor,
  SOURCE_LABELS,
  type AreaKind,
  type AreaResult,
  type MeasureSource,
  type Opening,
  type OpeningRule,
  type Room,
} from "@/trades/painting";

/**
 * Bewertet einen Angebotsentwurf: berechnet Mengen aus Raummaßen, sammelt
 * offene Punkte und prüft die Freigabebedingungen. Wird im Editor (sofortige
 * Neuberechnung) und auf dem Server (beim Speichern und bei der Freigabe)
 * identisch verwendet.
 */

export type QuantitySource = "calculated" | "manual" | "override";

export interface EvalRoom {
  id: string;
  name: string;
  length: string | null;
  lengthSource: MeasureSource;
  lengthConfirmed: boolean;
  width: string | null;
  widthSource: MeasureSource;
  widthConfirmed: boolean;
  height: string | null;
  heightSource: MeasureSource;
  heightConfirmed: boolean;
  openings: Opening[];
}

export interface EvalItem {
  id: string;
  description: string;
  roomId: string | null;
  areaKind: AreaKind | null;
  quantitySource: QuantitySource;
  /** Gespeicherte bzw. eingegebene Menge. Für „calculated“ ist die berechnete Menge maßgeblich. */
  quantity: string | null;
  quantityReason: string | null;
  unit: string;
  unitPriceCents: number | null;
  taxRate: string | null;
  confirmed: boolean;
}

export interface EvalInput {
  rooms: EvalRoom[];
  items: EvalItem[];
  openingRule: OpeningRule;
  smallBusiness: boolean;
  discountPercent: string | null;
  customerId: string | null;
}

export interface EvalLine {
  id: string;
  quantity: string | null;
  computedQuantity: string | null;
  trace: string;
  estimated: boolean;
  issues: string[];
}

export interface OfferEvaluation {
  rooms: Record<string, { wall: AreaResult; ceiling: AreaResult }>;
  lines: EvalLine[];
  totals: OfferTotals | null;
  totalsError: string | null;
  /** Gründe, warum die Freigabe gesperrt ist. Leer = freigabefähig. */
  blockers: string[];
  /** Geschätzte Maße, die noch einzeln bestätigt werden müssen. */
  unconfirmedEstimates: string[];
  estimatedBasis: boolean;
}

export function toPaintingRoom(r: EvalRoom): Room {
  return {
    name: r.name,
    length: { value: r.length, source: r.lengthSource, estimateConfirmed: r.lengthConfirmed },
    width: { value: r.width, source: r.widthSource, estimateConfirmed: r.widthConfirmed },
    height: { value: r.height, source: r.heightSource, estimateConfirmed: r.heightConfirmed },
    openings: r.openings,
  };
}

function sameDecimal(a: string | null, b: string | null): boolean {
  const da = parseDecimal(a);
  const db = parseDecimal(b);
  if (!da || !db) return da === db;
  return da.equals(db);
}

export function evaluateOffer(input: EvalInput): OfferEvaluation {
  const roomById = new Map(input.rooms.map((r) => [r.id, r]));
  const roomAreas: OfferEvaluation["rooms"] = {};
  for (const r of input.rooms) {
    const pr = toPaintingRoom(r);
    roomAreas[r.id] = { wall: areaFor("wall", pr, input.openingRule), ceiling: areaFor("ceiling", pr, input.openingRule) };
  }

  const unconfirmed = new Set<string>();
  let estimatedBasis = false;
  const lines: EvalLine[] = input.items.map((item) => {
    const issues: string[] = [];
    let quantity: string | null = item.quantity;
    let computed: string | null = null;
    let trace = "";
    let estimated = false;

    if (item.roomId && item.areaKind) {
      const room = roomById.get(item.roomId);
      if (!room) {
        issues.push("Raum fehlt");
      } else {
        const area = roomAreas[room.id][item.areaKind];
        if (area.ok) {
          computed = area.quantity;
          trace = area.trace;
          estimated = area.estimated;
          area.unconfirmedEstimates.forEach((u) => unconfirmed.add(u));
        } else if (item.quantitySource === "calculated") {
          issues.push(area.message);
          trace = area.message;
        } else {
          trace = `Berechnung nicht möglich: ${area.message}`;
        }
      }
    }

    if (item.quantitySource === "calculated") {
      quantity = computed;
      // Gespeicherte Menge weicht ab (z. B. geänderte Abzugsregel) → neu bestätigen
      if (item.confirmed && !sameDecimal(item.quantity, computed)) issues.push("Menge hat sich geändert – bitte neu bestätigen");
    } else if (item.quantitySource === "override") {
      if (!item.quantityReason?.trim()) issues.push("Begründung für geänderte Menge fehlt");
      trace = `${trace ? trace + "\n" : ""}Manuell geändert auf ${item.quantity ?? "–"} (Begründung: ${item.quantityReason ?? "–"})`;
    } else {
      trace = "Manuelle Eingabe";
    }
    if (estimated) estimatedBasis = true;
    return { id: item.id, quantity, computedQuantity: computed, trace, estimated, issues };
  });

  let totals: OfferTotals | null = null;
  let totalsError: string | null = null;
  try {
    totals = calculateOffer({
      discountPercent: input.discountPercent,
      smallBusiness: input.smallBusiness,
      lines: input.items.map<LineInput>((item, i) => ({
        id: item.id,
        description: item.description,
        quantity: lines[i].quantity,
        unit: item.unit,
        unitPriceCents: item.unitPriceCents,
        taxRate: item.taxRate,
        confirmed: item.confirmed && !lines[i].issues.some((x) => x.startsWith("Menge hat sich geändert")),
        quantityIssues: lines[i].issues,
      })),
    });
  } catch (e) {
    totalsError = (e as Error).message;
  }

  const blockers: string[] = [];
  if (!input.customerId) blockers.push("Kein Kunde zugeordnet");
  if (input.items.length === 0) blockers.push("Keine Positionen");
  if (totalsError) blockers.push(totalsError);
  totals?.lines.forEach((l, i) => {
    if (!l.complete) blockers.push(`Pos. ${i + 1} „${input.items[i].description}“: ${l.openReasons.join(", ")}`);
  });
  for (const u of unconfirmed) blockers.push(`Schätzwert bestätigen: ${u}`);

  return {
    rooms: roomAreas,
    lines,
    totals,
    totalsError,
    blockers,
    unconfirmedEstimates: [...unconfirmed],
    estimatedBasis,
  };
}

export function describeMeasure(value: string | null, source: MeasureSource): string {
  if (source === "missing" || value === null) return "fehlt";
  const d = parseDecimal(value);
  return `${d ? d.toFixed(2).replace(".", ",") : value} m (${SOURCE_LABELS[source]})`;
}

export function isPositiveDecimal(v: string | null): boolean {
  const d = parseDecimal(v);
  return !!d && d.greaterThan(new D(0));
}
