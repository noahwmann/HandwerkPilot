import { z } from "zod";
import { TASK_KEYS } from "@/trades/painting";

/**
 * Ausgabe der KI-Analyse. Bewusst OHNE Preis-, Mengen- oder Summenfelder:
 * Die KI liefert nur erkannte Arbeiten, genannte Angaben mit wörtlichem
 * Beleg aus der Anfrage, fehlende Angaben und Rückfragen.
 * Alle Objekte sind strikt – unbekannte Felder (z. B. „price“) sind ungültig.
 */
export const evidenced = z
  .object({
    value: z.string().describe("Der genannte Wert, so wie er in der Anfrage steht"),
    evidence: z.string().describe("Wörtliches Zitat aus der Anfrage, das den Wert belegt"),
  })
  .strict();

export const measureSchema = z
  .object({
    value: z.string().describe("Zahl in Metern, wie in der Anfrage genannt, z. B. \"4,5\""),
    evidence: z.string().describe("Wörtliches Zitat aus der Anfrage, das die Zahl enthält"),
  })
  .strict();

export const analysisSchema = z
  .object({
    customer: z
      .object({
        name: evidenced.nullable(),
        email: evidenced.nullable(),
        phone: evidenced.nullable(),
        address: evidenced.nullable(),
      })
      .strict(),
    rooms: z
      .array(
        z
          .object({
            name: z.string().describe("Raumbezeichnung, z. B. Wohnzimmer"),
            evidence: z.string().describe("Wörtliches Zitat, in dem der Raum genannt wird"),
            length: measureSchema.nullable(),
            width: measureSchema.nullable(),
            height: measureSchema.nullable().describe("Raumhöhe; null, wenn nicht ausdrücklich genannt"),
            floor_area_m2: measureSchema.nullable().describe("Nur wenn eine Grundfläche genannt ist; wird nie als Wandfläche verwendet"),
          })
          .strict(),
      )
      .max(30),
    tasks: z
      .array(
        z
          .object({
            task_key: z.enum(TASK_KEYS),
            description: z.string().describe("Kurze Beschreibung der Arbeit in eigenen Worten"),
            room_names: z.array(z.string()).describe("Namen der betroffenen Räume aus rooms; leer, wenn unklar"),
            evidence: z.string().describe("Wörtliches Zitat aus der Anfrage"),
          })
          .strict(),
      )
      .max(50),
    notes: z
      .array(z.object({ text: z.string(), evidence: z.string() }).strict())
      .max(20)
      .describe("Weitere genannte Angaben wie Farbton, Termin, Zustand der Wände"),
    color_mentioned: z.boolean().describe("true, wenn ein Farbton oder eine Farbe genannt ist"),
    missing_info: z.array(z.string()).max(20).describe("Angaben, die für ein Angebot fehlen"),
    questions: z
      .array(z.object({ priority: z.enum(["high", "medium", "low"]), text: z.string() }).strict())
      .max(15)
      .describe("Rückfragen an den Kunden, höflich formuliert (Sie-Form)"),
  })
  .strict();

export type Analysis = z.infer<typeof analysisSchema>;
