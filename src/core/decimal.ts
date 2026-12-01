import Decimal from "decimal.js";

/**
 * Decimal helpers. Quantities and measures are never calculated with
 * JavaScript floats; all arithmetic goes through decimal.js.
 */
export const D = Decimal.clone({ precision: 40, rounding: Decimal.ROUND_HALF_UP });
export type Dec = InstanceType<typeof D>;

const DECIMAL_PATTERN = /^-?\d+(?:[.,]\d+)?$/;

/**
 * Parses a decimal from user input. Accepts German ("7,5") and English
 * ("7.5") decimal separators. Thousands separators are rejected on purpose
 * because "1.000" is ambiguous. Returns null for empty or invalid input.
 */
export function parseDecimal(input: string | number | null | undefined): Dec | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return null;
    return new D(input.toString());
  }
  const trimmed = input.trim().replace(/\s/g, "");
  if (trimmed === "" || !DECIMAL_PATTERN.test(trimmed)) return null;
  return new D(trimmed.replace(",", "."));
}

/** Commercial rounding (half away from zero) to the given number of places. */
export function roundTo(value: Dec, places: number): Dec {
  return value.toDecimalPlaces(places, D.ROUND_HALF_UP);
}

/** Rounds a decimal amount of cents to an integer number of cents. */
export function toCents(value: Dec): number {
  const rounded = value.toDecimalPlaces(0, D.ROUND_HALF_UP);
  const n = rounded.toNumber();
  if (!Number.isSafeInteger(n)) throw new Error("Betrag außerhalb des zulässigen Bereichs");
  return n;
}

/** Formats a decimal for German display, e.g. 60 → "60,00". */
export function formatDecimalDe(value: Dec | string | null, places = 2): string {
  if (value === null) return "–";
  const d = typeof value === "string" ? parseDecimal(value) : value;
  if (!d) return "–";
  const fixed = roundTo(d, places).toFixed(places);
  const [int, frac] = fixed.split(".");
  const sign = int.startsWith("-") ? "-" : "";
  const digits = sign ? int.slice(1) : int;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return frac ? `${sign}${grouped},${frac}` : `${sign}${grouped}`;
}

/** Canonical string form for storage (dot separator, no exponent). */
export function decToString(value: Dec): string {
  return value.toFixed();
}
