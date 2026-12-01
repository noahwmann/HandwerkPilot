export interface ActionState {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export const initialState: ActionState = {};

/** Liefert eine verständliche Meldung aus einem Supabase-/Zod-Fehler. */
export function errorMessage(e: unknown, fallback = "Es ist ein Fehler aufgetreten."): string {
  if (e && typeof e === "object" && "message" in e && typeof e.message === "string") {
    const msg = e.message;
    if (/violates foreign key constraint/.test(msg)) return "Der Datensatz wird noch verwendet oder verweist auf ungültige Daten.";
    if (/duplicate key/.test(msg)) return "Ein solcher Eintrag existiert bereits.";
    if (/permission denied|row-level security/.test(msg)) return "Keine Berechtigung für diese Aktion.";
    return msg;
  }
  return fallback;
}

export function str(form: FormData, key: string): string {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export function optStr(form: FormData, key: string): string | null {
  const v = str(form, key);
  return v === "" ? null : v;
}
