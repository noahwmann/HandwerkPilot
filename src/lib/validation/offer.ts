import { z } from "zod";
import { parseDecimal } from "@/core/decimal";
import { MEASURE_SOURCES, UNITS } from "@/trades/painting";

const decimalOrNull = z
  .string()
  .nullable()
  .transform((v, ctx) => {
    if (v === null || v.trim() === "") return null;
    const d = parseDecimal(v);
    if (!d) {
      ctx.addIssue({ code: "custom", message: `„${v}“ ist keine gültige Zahl` });
      return z.NEVER;
    }
    return d.toFixed();
  });

const measure = z.object({ value: decimalOrNull, source: z.enum(MEASURE_SOURCES) });

export const openingSchema = z.object({
  kind: z.enum(["door", "window", "other"]),
  width: z.string(),
  height: z.string(),
  count: z.number().int().min(1).max(100),
});

export const draftPayloadSchema = z.object({
  header: z.object({
    customer_id: z.uuid().nullable(),
    title: z.string().trim().min(1, "Titel fehlt").max(200),
    description: z.string().max(5000),
    valid_until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    discount_percent: z.string(),
  }),
  rooms: z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string().trim().min(1, "Raumname fehlt").max(100),
        length: measure,
        width: measure,
        height: measure,
        openings: z.array(openingSchema).max(50),
      }),
    )
    .max(50),
  items: z
    .array(
      z.object({
        id: z.uuid(),
        service_id: z.uuid().nullable(),
        room_id: z.uuid().nullable(),
        area_kind: z.enum(["wall", "ceiling"]).nullable(),
        description: z.string().trim().min(1, "Positionstext fehlt").max(2000),
        quantity_source: z.enum(["calculated", "manual", "override"]),
        quantity: decimalOrNull,
        quantity_reason: z.string().max(500).nullable(),
        unit: z.enum(UNITS),
        unit_price_cents: z.number().int().min(0).nullable(),
        tax_rate: decimalOrNull,
      }),
    )
    .max(200),
});

export type DraftPayload = z.input<typeof draftPayloadSchema>;
export type ParsedDraft = z.output<typeof draftPayloadSchema>;
