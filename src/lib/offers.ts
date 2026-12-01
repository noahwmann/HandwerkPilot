import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { numStr } from "@/lib/numeric";
import { evaluateOffer, type EvalInput, type EvalItem, type EvalRoom, type OfferEvaluation, type QuantitySource } from "@/lib/offer-eval";
import type { AreaKind, MeasureSource, Opening, OpeningRule } from "@/trades/painting";

type DB = SupabaseClient<Database>;
type Tables = Database["public"]["Tables"];
export type OfferRow = Tables["offers"]["Row"];
export type ItemRow = Tables["offer_items"]["Row"];
export type CompanyRow = Tables["companies"]["Row"];
export type SettingsRow = Tables["company_settings"]["Row"];
export type CustomerRow = Tables["customers"]["Row"];

export function openingRuleOf(settings: SettingsRow): OpeningRule {
  if (settings.opening_rule === "all") return { mode: "all" };
  if (settings.opening_rule === "threshold" && settings.opening_threshold_m2 !== null) {
    return { mode: "threshold", thresholdM2: String(settings.opening_threshold_m2) };
  }
  return null;
}

export interface LoadedOffer {
  offer: OfferRow;
  rooms: EvalRoom[];
  items: Array<EvalItem & { serviceId: string | null; position: number; confirmedAt: string | null }>;
}

export async function loadOffer(supabase: DB, offerId: string): Promise<LoadedOffer | null> {
  const { data: offer } = await supabase.from("offers").select("*").eq("id", offerId).maybeSingle();
  if (!offer) return null;
  const [{ data: rooms }, { data: items }] = await Promise.all([
    supabase.from("rooms").select("*, openings(*)").eq("offer_id", offerId).order("position").order("created_at"),
    supabase.from("offer_items").select("*").eq("offer_id", offerId).order("position").order("created_at"),
  ]);
  return {
    offer,
    rooms: (rooms ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      length: numStr(r.length),
      lengthSource: r.length_source as MeasureSource,
      lengthConfirmed: r.length_estimate_confirmed,
      width: numStr(r.width),
      widthSource: r.width_source as MeasureSource,
      widthConfirmed: r.width_estimate_confirmed,
      height: numStr(r.height),
      heightSource: r.height_source as MeasureSource,
      heightConfirmed: r.height_estimate_confirmed,
      openings: (r.openings ?? [])
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map<Opening>((o) => ({ kind: o.kind as Opening["kind"], width: String(o.width), height: String(o.height), count: o.count })),
    })),
    items: (items ?? []).map((i) => ({
      id: i.id,
      serviceId: i.service_id,
      position: i.position,
      description: i.description,
      roomId: i.room_id,
      areaKind: i.area_kind as AreaKind | null,
      quantitySource: i.quantity_source as QuantitySource,
      quantity: numStr(i.quantity),
      quantityReason: i.quantity_reason,
      unit: i.unit,
      unitPriceCents: i.unit_price_cents,
      taxRate: numStr(i.tax_rate),
      confirmed: i.confirmed_at !== null,
      confirmedAt: i.confirmed_at,
    })),
  };
}

export function evalInputFor(loaded: LoadedOffer, settings: SettingsRow): EvalInput {
  return {
    rooms: loaded.rooms,
    items: loaded.items,
    openingRule: openingRuleOf(settings),
    smallBusiness: settings.small_business,
    discountPercent: numStr(loaded.offer.discount_percent),
    customerId: loaded.offer.customer_id,
  };
}

export function evaluateLoaded(loaded: LoadedOffer, settings: SettingsRow): OfferEvaluation {
  return evaluateOffer(evalInputFor(loaded, settings));
}

/** Unveränderlicher Inhalt einer freigegebenen Version (und der Entwurfsvorschau). */
export interface OfferSnapshot {
  schema: 1;
  offer_number?: number;
  version_number?: number;
  approved_at?: string;
  draft?: boolean;
  created_on: string;
  company: Pick<CompanyRow, "name" | "owner_name" | "street" | "postal_code" | "city" | "phone" | "email" | "website" | "tax_number" | "vat_id" | "bank_name" | "iban" | "bic" | "logo_path">;
  customer: Pick<CustomerRow, "name" | "company_name" | "street" | "postal_code" | "city" | "email" | "phone"> | null;
  offer: { title: string; description: string | null; valid_until: string | null; discount_percent: string };
  settings: { small_business: boolean; small_business_note: string | null; payment_terms: string | null };
  lines: Array<{
    position: number;
    description: string;
    room: string | null;
    quantity: string;
    unit: string;
    unit_price_cents: number;
    tax_rate: string | null;
    net_cents: number;
    trace: string;
    estimated: boolean;
  }>;
  totals: {
    net_before_discount_cents: number;
    discount_cents: number;
    net_cents: number;
    tax_groups: Array<{ rate: string; net_cents: number; tax_cents: number }>;
    tax_cents: number;
    gross_cents: number;
    complete: boolean;
  };
  estimated_basis: boolean;
  open_points: string[];
}

export function buildSnapshot(args: {
  loaded: LoadedOffer;
  evaluation: OfferEvaluation;
  company: CompanyRow;
  settings: SettingsRow;
  customer: CustomerRow | null;
  today: string;
  draft: boolean;
}): OfferSnapshot {
  const { loaded, evaluation, company, settings, customer } = args;
  const totals = evaluation.totals;
  const roomName = new Map(loaded.rooms.map((r) => [r.id, r.name]));
  return {
    schema: 1,
    draft: args.draft || undefined,
    created_on: args.today,
    company: {
      name: company.name, owner_name: company.owner_name, street: company.street, postal_code: company.postal_code,
      city: company.city, phone: company.phone, email: company.email, website: company.website,
      tax_number: company.tax_number, vat_id: company.vat_id, bank_name: company.bank_name, iban: company.iban,
      bic: company.bic, logo_path: company.logo_path,
    },
    customer: customer
      ? {
          name: customer.name, company_name: customer.company_name, street: customer.street,
          postal_code: customer.postal_code, city: customer.city, email: customer.email, phone: customer.phone,
        }
      : null,
    offer: {
      title: loaded.offer.title,
      description: loaded.offer.description,
      valid_until: loaded.offer.valid_until,
      discount_percent: String(loaded.offer.discount_percent),
    },
    settings: {
      small_business: settings.small_business,
      small_business_note: settings.small_business_note,
      payment_terms: settings.payment_terms,
    },
    lines: loaded.items.map((item, i) => {
      const line = totals?.lines[i];
      return {
        position: i + 1,
        description: item.description,
        room: item.roomId ? (roomName.get(item.roomId) ?? null) : null,
        quantity: line?.quantity ?? evaluation.lines[i].quantity ?? "0",
        unit: item.unit,
        unit_price_cents: item.unitPriceCents ?? 0,
        tax_rate: line?.taxRate ?? null,
        net_cents: line?.netCents ?? 0,
        trace: evaluation.lines[i].trace,
        estimated: evaluation.lines[i].estimated,
      };
    }),
    totals: {
      net_before_discount_cents: totals?.netBeforeDiscountCents ?? 0,
      discount_cents: totals?.discountCents ?? 0,
      net_cents: totals?.netCents ?? 0,
      tax_groups: (totals?.taxGroups ?? []).map((g) => ({ rate: g.rate, net_cents: g.netCents, tax_cents: g.taxCents })),
      tax_cents: totals?.taxCents ?? 0,
      gross_cents: totals?.grossCents ?? 0,
      complete: totals?.complete ?? false,
    },
    estimated_basis: evaluation.estimatedBasis,
    open_points: evaluation.blockers,
  };
}

export function todayIso(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
