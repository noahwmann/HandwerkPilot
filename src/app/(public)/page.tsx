import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PilotForm } from "./pilot-form";

const steps = [
  ["Anfrage einfügen", "E-Mail oder Nachricht des Kunden hineinkopieren."],
  ["Prüfen", "Erkannte Arbeiten und genannte Maße – jeweils mit Beleg aus dem Text. Nichts wird erfunden."],
  ["Maße ergänzen", "Fehlende Maße eintragen, Herkunft festhalten. Rückfragen zum Kopieren."],
  ["Kalkulieren", "Mit deinen eigenen Preisen. Rechenweg je Position nachvollziehbar."],
  ["Freigeben", "Erst wenn alles bestätigt ist. Jede Freigabe wird als unveränderliche Version mit PDF gespeichert."],
];

export default function LandingPage() {
  return (
    <>
      <section className="mx-auto max-w-5xl px-4 py-16">
        <p className="mb-3 text-sm font-medium text-primary">Pilotphase für Malerbetriebe</p>
        <h1 className="max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
          Von der Kundenanfrage zum geprüften Angebot – ohne dass etwas erfunden wird.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          AngebotsPilot liest Anfragen, rechnet Wand- und Deckenflächen aus deinen Maßen und kalkuliert mit deinen Preisen.
          Die KI berechnet nie Preise oder Mengen – das letzte Wort hast du.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#pilot" className={buttonVariants({ size: "lg" })}>Zum Pilot anmelden</a>
          <Link href="/register" className={buttonVariants({ size: "lg", variant: "outline" })}>Konto erstellen</Link>
        </div>
      </section>

      <section className="bg-muted/40 py-12">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-6 text-xl font-semibold">So funktioniert es</h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map(([title, text], i) => (
              <li key={title} className="rounded-lg border border-border bg-background p-4">
                <span className="text-sm text-muted-foreground">{i + 1}.</span>
                <p className="font-medium">{title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="pilot" className="mx-auto max-w-2xl px-4 py-12">
        <h2 className="mb-2 text-xl font-semibold">Am Pilot teilnehmen</h2>
        <p className="mb-6 text-sm text-muted-foreground">
          Wir suchen Malerbetriebe, die AngebotsPilot im Alltag testen und uns ehrlich sagen, was fehlt.
        </p>
        <Card>
          <CardContent className="pt-5">
            <PilotForm />
          </CardContent>
        </Card>
      </section>
    </>
  );
}
