import { NextResponse, type NextRequest } from "next/server";
import { requireCompany } from "@/lib/auth";
import { toCsv } from "@/lib/csv";

/** Datenexport des eigenen Betriebs (RLS). JSON komplett, CSV je Tabelle. */
export async function GET(request: NextRequest) {
  const { supabase, company, settings } = await requireCompany();
  const format = request.nextUrl.searchParams.get("format") ?? "json";
  const stamp = new Date().toISOString().slice(0, 10);

  const [customers, services, offers, rooms, openings, items, versions, requests] = await Promise.all([
    supabase.from("customers").select("*").order("created_at"),
    supabase.from("services").select("*").order("created_at"),
    supabase.from("offers").select("*").order("created_at"),
    supabase.from("rooms").select("*").order("created_at"),
    supabase.from("openings").select("*").order("created_at"),
    supabase.from("offer_items").select("*").order("created_at"),
    supabase.from("offer_versions").select("*").order("approved_at"),
    supabase.from("ai_requests").select("id, offer_id, input_text, output, status, model, prompt_version, token_usage, created_at, purged_at").order("created_at"),
  ]);

  const csv = (rows: Record<string, unknown>[] | null, name: string) => {
    const data = rows ?? [];
    const cols = data.length ? Object.keys(data[0]) : [];
    const body = toCsv([cols, ...data.map((r) => cols.map((c) => (typeof r[c] === "object" && r[c] !== null ? JSON.stringify(r[c]) : r[c])))]);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${name}-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  };

  if (format === "customers.csv") return csv(customers.data, "kunden");
  if (format === "services.csv") return csv(services.data, "leistungen");
  if (format === "offers.csv") return csv(offers.data, "angebote");

  const body = JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      company,
      settings,
      customers: customers.data,
      services: services.data,
      offers: offers.data,
      rooms: rooms.data,
      openings: openings.data,
      offer_items: items.data,
      offer_versions: versions.data,
      ai_requests: requests.data,
    },
    null,
    2,
  );
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="angebotspilot-export-${stamp}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
