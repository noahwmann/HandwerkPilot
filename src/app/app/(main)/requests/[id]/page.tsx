import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import type { ReviewModel } from "@/ai/guard";
import { Review } from "./review";

export const metadata: Metadata = { title: "Anfrage prüfen" };

export default async function RequestPage({ params }: PageProps<"/app/requests/[id]">) {
  const { id } = await params;
  const { supabase } = await requireCompany();
  const { data: req } = await supabase.from("ai_requests").select("*").eq("id", id).maybeSingle();
  if (!req) notFound();
  if (req.purged_at) return <Alert>Diese Anfrage wurde nach Ablauf der Löschfrist geleert.</Alert>;
  if (req.offer_id) {
    return (
      <Alert>
        Bereits übernommen. <Link className="underline" href={`/app/offers/${req.offer_id}`}>Zum Angebot</Link>
      </Alert>
    );
  }
  if (req.status !== "succeeded" || !req.output) {
    return (
      <Alert variant="error">
        Analyse fehlgeschlagen: {req.error}. <Link className="underline" href="/app/offers/new">Manuell erfassen</Link>
      </Alert>
    );
  }
  const [{ data: services }, { data: customers }] = await Promise.all([
    supabase.from("services").select("id, name, task_key, net_price_cents").eq("active", true).order("name"),
    supabase.from("customers").select("id, name").order("name"),
  ]);

  return (
    <>
      <PageHeader title="Anfrage prüfen" description="Links der Originaltext, rechts die erkannten Angaben. Nur Ausgewähltes wird übernommen." />
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <Card className="h-fit lg:sticky lg:top-4">
          <CardHeader>
            <CardTitle>Originaltext</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap break-words font-sans text-sm" data-testid="original-text">{req.input_text}</pre>
            <p className="mt-3 text-xs text-muted-foreground">Modell: {req.model} · Prompt: {req.prompt_version}</p>
          </CardContent>
        </Card>
        <Review requestId={id} review={req.output as unknown as ReviewModel} services={services ?? []} customers={customers ?? []} />
      </div>
    </>
  );
}
