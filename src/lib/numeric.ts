/**
 * Postgres-numeric-Werte werden als exakte Dezimal-Strings an PostgREST
 * gesendet (keine Float-Rundung). Die generierten Typen kennen dafür nur
 * `number`; dieser Helfer macht die bewusste Abweichung sichtbar.
 */
export function numeric(value: string): number;
export function numeric(value: string | null): number | null;
export function numeric(value: string | null): number | null {
  return value as unknown as number | null;
}

/** Liest einen numeric-Wert aus PostgREST als String (für decimal.js). */
export function numStr(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return String(value);
}
