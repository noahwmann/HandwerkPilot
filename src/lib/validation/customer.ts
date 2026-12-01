import { z } from "zod";

const opt = (max: number) =>
  z.string().trim().max(max, `Höchstens ${max} Zeichen`).transform((v) => (v === "" ? null : v));

export const customerSchema = z.object({
  name: z.string().trim().min(1, "Name fehlt").max(200),
  company_name: opt(200),
  email: opt(200).refine((v) => v === null || z.email().safeParse(v).success, "Ungültige E-Mail-Adresse"),
  phone: opt(50),
  street: opt(200),
  postal_code: opt(20),
  city: opt(100),
  notes: opt(5000),
});
export type CustomerInput = z.infer<typeof customerSchema>;
export const CUSTOMER_KEYS = Object.keys(customerSchema.shape);
