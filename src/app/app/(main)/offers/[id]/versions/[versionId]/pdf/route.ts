import { NextResponse, type NextRequest } from "next/server";
import { requireCompany } from "@/lib/auth";

/** Leitet auf einen kurzlebigen, signierten Download-Link des privaten PDFs um. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/app/offers/[id]/versions/[versionId]/pdf">) {
  const { id, versionId } = await ctx.params;
  const { supabase } = await requireCompany();
  const { data: version } = await supabase
    .from("offer_versions")
    .select("pdf_path, version_number, snapshot")
    .eq("id", versionId)
    .eq("offer_id", id)
    .maybeSingle();
  if (!version?.pdf_path) return new NextResponse("PDF nicht gefunden", { status: 404 });
  const number = (version.snapshot as { offer_number?: number }).offer_number ?? "x";
  const { data, error } = await supabase.storage
    .from("offer-pdfs")
    .createSignedUrl(version.pdf_path, 60, { download: `Angebot-AN-${String(number).padStart(4, "0")}-v${version.version_number}.pdf` });
  if (error || !data) return new NextResponse("PDF nicht verfügbar", { status: 404 });
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "no-store" } });
}
