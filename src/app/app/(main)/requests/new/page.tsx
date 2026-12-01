import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, PageHeader } from "@/components/ui/misc";
import { AI_LIMITS } from "@/ai";
import { requireCompany } from "@/lib/auth";
import { AnalyzeForm } from "./analyze-form";

export const metadata: Metadata = { title: "Anfrage analysieren" };

export default async function NewRequestPage() {
  const { settings } = await requireCompany();
  return (
    <>
      <PageHeader title="Anfrage analysieren" description="Die KI erkennt Arbeiten und genannte Angaben. Sie berechnet keine Preise, Mengen oder Summen." />
      <Alert variant="warning" className="mb-4">
        Pilotphase: Bitte nur Testdaten oder Anfragen mit Einwilligung verwenden. Anfragetexte werden nach {settings.ai_retention_days} Tagen gelöscht.
      </Alert>
      <Card>
        <CardContent className="pt-5">
          <AnalyzeForm maxChars={AI_LIMITS.maxInputChars} />
        </CardContent>
      </Card>
    </>
  );
}
