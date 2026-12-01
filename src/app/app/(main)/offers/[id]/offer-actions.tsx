"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/misc";
import type { OfferStatus } from "@/core/offer-status";
import { approveOffer, deleteOffer, duplicateOffer, regenerateVersionPdf, setOfferStatus } from "../actions";

export function OfferActions({
  offerId,
  status,
  canApprove,
  hasVersions,
}: {
  offerId: string;
  status: OfferStatus;
  canApprove: boolean;
  hasVersions: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  function run(fn: () => Promise<{ error?: string; message?: string } | void>, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    start(async () => {
      const res = await fn();
      if (res && res.error) setMsg({ kind: "error", text: res.error });
      else {
        setMsg(res && res.message ? { kind: "success", text: res.message } : null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <a href={`/app/offers/${offerId}/preview`} target="_blank" rel="noopener" className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm hover:bg-muted">
          Vorschau (PDF)
        </a>
        {status === "draft" && (
          <Button
            disabled={pending || !canApprove}
            title={canApprove ? undefined : "Erst alle offenen Punkte erledigen und speichern"}
            onClick={() => run(() => approveOffer(offerId), "Angebot freigeben? Es entsteht eine unveränderliche Version mit PDF.")}
          >
            Freigeben
          </Button>
        )}
        {status === "approved" && <Button disabled={pending} onClick={() => run(() => setOfferStatus(offerId, "sent"))}>Als versendet markieren</Button>}
        {status === "sent" && (
          <>
            <Button disabled={pending} onClick={() => run(() => setOfferStatus(offerId, "accepted"))}>Angenommen</Button>
            <Button variant="outline" disabled={pending} onClick={() => run(() => setOfferStatus(offerId, "rejected"))}>Abgelehnt</Button>
          </>
        )}
        {(status === "approved" || status === "sent" || status === "rejected") && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => run(() => setOfferStatus(offerId, "draft"), "Angebot wieder bearbeiten? Es wird zum Entwurf; freigegebene Versionen bleiben erhalten.")}
          >
            Bearbeiten
          </Button>
        )}
        <Button variant="outline" disabled={pending} onClick={() => run(() => duplicateOffer(offerId))}>Duplizieren</Button>
        {status === "draft" && !hasVersions && (
          <Button variant="ghost" disabled={pending} onClick={() => run(() => deleteOffer(offerId), "Entwurf endgültig löschen?")}>Löschen</Button>
        )}
      </div>
      {msg && <Alert variant={msg.kind === "error" ? "error" : "success"}>{msg.text}</Alert>}
    </div>
  );
}

export function RegeneratePdf({ offerId, versionId }: { offerId: string; versionId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => { await regenerateVersionPdf(offerId, versionId); router.refresh(); })}>
      PDF erzeugen
    </Button>
  );
}
