import { D, parseDecimal } from "./decimal";

/** Formats integer cents as German currency, e.g. 60690 → "606,90 €". */
export function formatCents(cents: number | null): string {
  if (cents === null) return "–";
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = (abs % 100).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${euros},${rest} €`;
}

/**
 * Parses a euro amount entered by a user ("8,50", "8.50", "8") into integer
 * cents. Returns null for empty input; throws for amounts with more than
 * two decimal places so nothing is silently rounded.
 */
export function parseEuroToCents(input: string | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const cleaned = input.replace(/€/g, "").trim();
  if (cleaned === "") return null;
  const d = parseDecimal(cleaned);
  if (!d) throw new Error(`Ungültiger Betrag: „${input}“`);
  if (d.decimalPlaces() > 2) throw new Error(`Betrag hat mehr als zwei Nachkommastellen: „${input}“`);
  return d.times(100).toNumber();
}

/** Cents → editable string with German decimal comma, e.g. 850 → "8,50". */
export function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return new D(cents).div(100).toFixed(2).replace(".", ",");
}
