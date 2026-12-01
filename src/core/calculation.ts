import { D, parseDecimal, roundTo, toCents, decToString } from "./decimal";

/**
 * Offer calculation core. Pure functions, no framework code.
 *
 * Rules (docs/PLAN.md, Abschnitt 3 „Rechenregeln“):
 * - Money is integer cents; quantities are decimals (never floats).
 * - Quantity is rounded commercially to 2 places, then line net to cents.
 * - Discount: one percentage on all lines, rounded per line to cents, before tax.
 * - Tax is calculated per tax rate on the net sum of that rate, rounded to cents.
 * - Small-business setting: no tax is shown.
 * - A line with missing quantity, price or tax rate stays open; the total is
 *   then "incomplete" and approval is blocked.
 * - A quantity only counts once the user has confirmed it.
 */

export interface LineInput {
  id: string;
  description: string;
  /** Decimal as string ("60", "60.5"); null when unknown. */
  quantity: string | null;
  unit: string;
  unitPriceCents: number | null;
  /** Tax rate in percent as decimal string ("19"); null when unknown. */
  taxRate: string | null;
  confirmed: boolean;
  /** Problems from the quantity calculation (missing measures, input errors). */
  quantityIssues?: string[];
}

export interface OfferCalcInput {
  lines: LineInput[];
  /** Discount in percent as decimal string; null or "0" for none. */
  discountPercent: string | null;
  smallBusiness: boolean;
}

export interface LineResult {
  id: string;
  complete: boolean;
  openReasons: string[];
  quantity: string | null;
  netCents: number | null;
  discountCents: number | null;
  netAfterDiscountCents: number | null;
  taxRate: string | null;
}

export interface TaxGroup {
  rate: string;
  netCents: number;
  taxCents: number;
}

export interface OfferTotals {
  lines: LineResult[];
  /** Sum of line nets of complete lines (before discount). */
  netBeforeDiscountCents: number;
  discountCents: number;
  netCents: number;
  taxGroups: TaxGroup[];
  taxCents: number;
  grossCents: number;
  complete: boolean;
  smallBusiness: boolean;
}

export class CalculationError extends Error {}

function parseDiscount(input: string | null): InstanceType<typeof D> {
  if (input === null || input.trim() === "") return new D(0);
  const d = parseDecimal(input);
  if (!d || d.isNegative() || d.greaterThan(100)) {
    throw new CalculationError("Rabatt muss zwischen 0 und 100 % liegen");
  }
  return d;
}

export function calculateLine(
  line: LineInput,
  discountPercent: InstanceType<typeof D>,
  smallBusiness: boolean,
): LineResult {
  const openReasons: string[] = [...(line.quantityIssues ?? [])];
  const qty = parseDecimal(line.quantity);

  if (line.quantity === null || line.quantity.trim() === "") openReasons.push("Menge fehlt");
  else if (!qty) openReasons.push("Menge ungültig");
  else if (!qty.greaterThan(0)) openReasons.push("Menge muss größer als 0 sein");

  if (line.unitPriceCents === null) openReasons.push("Preis fehlt");
  else if (!Number.isInteger(line.unitPriceCents) || line.unitPriceCents < 0) openReasons.push("Preis ungültig");

  let taxRate: string | null = null;
  if (!smallBusiness) {
    const rate = parseDecimal(line.taxRate);
    if (line.taxRate === null || line.taxRate.trim() === "") openReasons.push("Steuersatz fehlt");
    else if (!rate || rate.isNegative() || rate.greaterThan(100)) openReasons.push("Steuersatz ungültig");
    else taxRate = decToString(rate);
  }

  if (openReasons.length === 0 && !line.confirmed) openReasons.push("Menge nicht bestätigt");

  const roundedQty = qty && qty.greaterThan(0) ? roundTo(qty, 2) : null;
  const canPrice = roundedQty !== null && line.unitPriceCents !== null && line.unitPriceCents >= 0;
  const netCents = canPrice ? toCents(roundedQty.times(line.unitPriceCents!)) : null;
  const discountCents = netCents !== null ? toCents(new D(netCents).times(discountPercent).div(100)) : null;
  const netAfterDiscountCents = netCents !== null && discountCents !== null ? netCents - discountCents : null;

  return {
    id: line.id,
    complete: openReasons.length === 0,
    openReasons,
    quantity: roundedQty ? roundedQty.toFixed(2) : null,
    netCents,
    discountCents,
    netAfterDiscountCents,
    taxRate,
  };
}

export function calculateOffer(input: OfferCalcInput): OfferTotals {
  const discount = parseDiscount(input.discountPercent);
  const lines = input.lines.map((l) => calculateLine(l, discount, input.smallBusiness));

  let netBefore = 0;
  let discountSum = 0;
  let net = 0;
  const byRate = new Map<string, number>();

  for (const line of lines) {
    if (!line.complete) continue;
    netBefore += line.netCents!;
    discountSum += line.discountCents!;
    net += line.netAfterDiscountCents!;
    if (!input.smallBusiness) {
      const rate = line.taxRate!;
      byRate.set(rate, (byRate.get(rate) ?? 0) + line.netAfterDiscountCents!);
    }
  }

  const taxGroups: TaxGroup[] = [...byRate.entries()]
    .sort(([a], [b]) => new D(b).comparedTo(new D(a)))
    .map(([rate, groupNet]) => ({
      rate,
      netCents: groupNet,
      taxCents: toCents(new D(groupNet).times(rate).div(100)),
    }));
  const tax = taxGroups.reduce((s, g) => s + g.taxCents, 0);

  return {
    lines,
    netBeforeDiscountCents: netBefore,
    discountCents: discountSum,
    netCents: net,
    taxGroups,
    taxCents: tax,
    grossCents: net + tax,
    complete: lines.length > 0 && lines.every((l) => l.complete),
    smallBusiness: input.smallBusiness,
  };
}
