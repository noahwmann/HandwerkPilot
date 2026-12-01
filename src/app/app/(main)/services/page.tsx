import type { Metadata } from "next";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Alert, Badge, EmptyState, PageHeader } from "@/components/ui/misc";
import { requireCompany } from "@/lib/auth";
import { formatCents } from "@/core/money";
import { TASK_LABELS, UNIT_LABELS, type TaskKey, type Unit } from "@/trades/painting";
import { addTemplate } from "./actions";

export const metadata: Metadata = { title: "Leistungen" };

export default async function ServicesPage({ searchParams }: PageProps<"/app/services">) {
  const { supabase } = await requireCompany();
  const sp = await searchParams;
  const { data: services } = await supabase.from("services").select("*").order("active", { ascending: false }).order("name");
  const withoutPrice = (services ?? []).filter((s) => s.active && s.net_price_cents === null).length;

  return (
    <>
      <PageHeader
        title="Leistungskatalog"
        description="Preise werden beim Einfügen ins Angebot kopiert. Spätere Änderungen ändern kein bestehendes Angebot."
        actions={
          <>
            <Link href="/app/services/import" className={buttonVariants({ variant: "outline" })}>CSV importieren</Link>
            <Link href="/app/services/new" className={buttonVariants()}>Neue Leistung</Link>
          </>
        }
      />
      {sp.welcome === "1" && (
        <Alert variant="success" className="mb-4">
          Betrieb angelegt. Die Malervorlage ist übernommen – trage jetzt deine Preise ein.
        </Alert>
      )}
      {withoutPrice > 0 && (
        <Alert variant="warning" className="mb-4">
          {withoutPrice} aktive Leistung(en) ohne Preis. Positionen damit bleiben im Angebot offen.
        </Alert>
      )}
      {!services?.length ? (
        <EmptyState title="Noch keine Leistungen">
          <p className="mb-3">Starte mit der Malervorlage (ohne Preise) oder importiere deine Preisliste.</p>
          <form action={addTemplate}>
            <Button>Malervorlage übernehmen</Button>
          </form>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">Bezeichnung</th>
                <th className="px-4 py-2 font-medium">Einheit</th>
                <th className="px-4 py-2 text-right font-medium">Netto/Einheit</th>
                <th className="px-4 py-2 font-medium">Arbeit</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {services.map((s) => (
                <tr key={s.id} className={s.active ? "" : "text-muted-foreground"}>
                  <td className="px-4 py-2">
                    {s.name} {!s.active && <Badge variant="muted">inaktiv</Badge>}
                  </td>
                  <td className="px-4 py-2">{UNIT_LABELS[s.unit as Unit]}</td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {s.net_price_cents === null ? <Badge variant="warning">kein Preis</Badge> : formatCents(s.net_price_cents)}
                  </td>
                  <td className="px-4 py-2">{s.task_key ? TASK_LABELS[s.task_key as TaskKey] : "–"}</td>
                  <td className="px-4 py-2 text-right">
                    <Link href={`/app/services/${s.id}`} className="text-primary hover:underline">Bearbeiten</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
