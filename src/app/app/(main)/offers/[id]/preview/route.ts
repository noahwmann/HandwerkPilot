import { NextResponse, type NextRequest } from "next/server";
import { requireCompany } from "@/lib/auth";
import { buildSnapshot, evaluateLoaded, loadOffer, todayIso } from "@/lib/offers";
import { renderOfferPdf } from "@/pdf/offer-document";

/** Entwurfsvorschau mit Wasserzeichen. Wird nicht gespeichert. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/app/offers/[id]/preview">) {
  const { id } = await ctx.params;
  const { supabase, company, settings } = await requireCompany();
  const loaded = await loadOffer(supabase, id);
  if (!loaded) return new NextResponse("Nicht gefunden", { status: 404 });
  const evaluation = evaluateLoaded(loaded, settings);
  const { data: customer } = loaded.offer.customer_id
    ? await supabase.from("customers").select("*").eq("id", loaded.offer.customer_id).single()
    : { data: null };
  const snapshot = buildSnapshot({ loaded, evaluation, company, settings, customer, today: todayIso(), draft: true });
  let logo: Buffer | null = null;
  if (company.logo_path) {
    const { data } = await supabase.storage.from("logos").download(company.logo_path);
    if (data) logo = Buffer.from(await data.arrayBuffer());
  }
  const pdf = await renderOfferPdf(snapshot, logo);
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="entwurf-vorschau.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
