"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { Alert, Badge } from "@/components/ui/misc";
import type { ReviewModel } from "@/ai/guard";
import { formatDecimalDe } from "@/core/decimal";
import { formatCents } from "@/core/money";
import { TASK_AREA, TASK_LABELS } from "@/trades/painting";
import { adoptRequest, type AdoptSelection } from "../actions";

interface Service { id: string; name: string; task_key: string | null; net_price_cents: number | null }

export function Review({
  requestId,
  review,
  services,
  customers,
}: {
  requestId: string;
  review: ReviewModel;
  services: Service[];
  customers: Array<{ id: string; name: string }>;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [customer, setCustomer] = useState<AdoptSelection["customer"]>({
    mode: review.customer.name ? "new" : "none",
    existingId: null,
    name: review.customer.name ?? "",
    email: review.customer.email ?? "",
    phone: review.customer.phone ?? "",
    street: review.customer.address ?? "",
  });
  const [rooms, setRooms] = useState<AdoptSelection["rooms"]>(
    review.rooms.map((_, index) => ({ index, include: false, length: false, width: false, height: false })),
  );
  const [tasks, setTasks] = useState<AdoptSelection["tasks"]>(
    review.tasks.map((t, index) => {
      const matches = services.filter((s) => s.task_key === t.taskKey);
      return {
        index,
        include: false,
        // Bei genau einem Treffer vorschlagen; bei mehreren wählt der Nutzer
        serviceId: matches.length === 1 ? matches[0].id : null,
        roomIndexes: t.roomNames.map((n) => review.rooms.findIndex((r) => r.name === n)).filter((i) => i >= 0),
      };
    }),
  );

  const questionsText = review.questions.map((q) => `- ${q.text}`).join("\n");

  function submit() {
    setError(null);
    start(async () => {
      const res = await adoptRequest(requestId, { customer, rooms, tasks });
      if (res?.error) setError(res.error);
    });
  }

  const setRoom = (i: number, patch: Partial<AdoptSelection["rooms"][number]>) =>
    setRooms((rs) => rs.map((r) => (r.index === i ? { ...r, ...patch } : r)));
  const setTask = (i: number, patch: Partial<AdoptSelection["tasks"][number]>) =>
    setTasks((ts) => ts.map((t) => (t.index === i ? { ...t, ...patch } : t)));

  return (
    <div className="space-y-6">
      {review.rejected.length > 0 && (
        <Alert variant="warning">
          Verworfen, weil kein Beleg im Text gefunden wurde: {review.rejected.join(" · ")}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Kunde</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select aria-label="Kunde übernehmen" value={customer.mode} onChange={(e) => setCustomer({ ...customer, mode: e.target.value as typeof customer.mode })} className="max-w-xs">
            <option value="none">Nicht übernehmen</option>
            <option value="new">Neuen Kunden anlegen</option>
            <option value="existing">Bestehenden Kunden wählen</option>
          </Select>
          {customer.mode === "new" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name *" htmlFor="c-name"><Input id="c-name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /></Field>
              <Field label="E-Mail" htmlFor="c-email"><Input id="c-email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} /></Field>
              <Field label="Telefon" htmlFor="c-phone"><Input id="c-phone" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} /></Field>
              <Field label="Adresse" htmlFor="c-street"><Input id="c-street" value={customer.street} onChange={(e) => setCustomer({ ...customer, street: e.target.value })} /></Field>
            </div>
          )}
          {customer.mode === "existing" && (
            <Select aria-label="Bestehender Kunde" value={customer.existingId ?? ""} onChange={(e) => setCustomer({ ...customer, existingId: e.target.value || null })} className="max-w-xs">
              <option value="">– wählen –</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Räume und genannte Maße</CardTitle>
          <CardDescription>Übernommene Maße erhalten die Herkunft „Kundenangabe“. Nicht genannte Maße bleiben leer.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {review.rooms.length === 0 && <p className="text-sm text-muted-foreground">Keine Räume erkannt.</p>}
          {review.rooms.map((r, i) => {
            const sel = rooms[i];
            return (
              <div key={i} className="rounded-md border border-border p-3 text-sm" data-testid="review-room">
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={sel.include} onChange={(e) => setRoom(i, { include: e.target.checked })} />
                  {r.name}
                </label>
                <p className="mt-1 text-xs text-muted-foreground">Beleg: „{r.evidence}“</p>
                <div className="mt-2 flex flex-wrap gap-4">
                  {(["length", "width", "height"] as const).map((dim) => {
                    const m = r[dim];
                    const label = { length: "Länge", width: "Breite", height: "Höhe" }[dim];
                    return m ? (
                      <label key={dim} className="flex items-center gap-1">
                        <input type="checkbox" disabled={!sel.include} checked={sel[dim]} onChange={(e) => setRoom(i, { [dim]: e.target.checked })} />
                        {label} {formatDecimalDe(m.value)} m <span className="text-xs text-muted-foreground">(„{m.evidence}“)</span>
                      </label>
                    ) : (
                      <span key={dim} className="text-muted-foreground">{label}: nicht genannt</span>
                    );
                  })}
                </div>
                {r.floorArea && (
                  <p className="mt-2 text-xs">
                    <Badge variant="muted">Grundfläche {formatDecimalDe(r.floorArea.value)} m² genannt</Badge> – wird nicht als Wandfläche verwendet.
                  </p>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Erkannte Arbeiten</CardTitle>
          <CardDescription>Leistung aus deinem Katalog zuordnen. Preise kommen ausschließlich aus dem Katalog.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {review.tasks.length === 0 && <p className="text-sm text-muted-foreground">Keine Arbeiten erkannt.</p>}
          {review.tasks.map((t, i) => {
            const sel = tasks[i];
            const matches = services.filter((s) => s.task_key === t.taskKey);
            const area = TASK_AREA[t.taskKey];
            return (
              <div key={i} className="rounded-md border border-border p-3 text-sm" data-testid="review-task">
                <label className="flex items-center gap-2 font-medium">
                  <input type="checkbox" checked={sel.include} onChange={(e) => setTask(i, { include: e.target.checked })} />
                  {TASK_LABELS[t.taskKey]} – {t.description}
                </label>
                <p className="mt-1 text-xs text-muted-foreground">Beleg: „{t.evidence}“</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <Select aria-label="Leistung" value={sel.serviceId ?? ""} disabled={!sel.include} onChange={(e) => setTask(i, { serviceId: e.target.value || null })}>
                    <option value="">{matches.length > 1 ? "– bitte wählen –" : "Ohne Katalog (Preis offen)"}</option>
                    {(matches.length ? matches : services).map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.net_price_cents === null ? "kein Preis" : formatCents(s.net_price_cents)})</option>
                    ))}
                  </Select>
                  {area && review.rooms.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {review.rooms.map((r, ri) => (
                        <label key={ri} className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            disabled={!sel.include}
                            checked={sel.roomIndexes.includes(ri)}
                            onChange={(e) =>
                              setTask(i, { roomIndexes: e.target.checked ? [...sel.roomIndexes, ri] : sel.roomIndexes.filter((x) => x !== ri) })
                            }
                          />
                          {r.name}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                {matches.length > 1 && <p className="mt-1 text-xs text-warning-foreground">Mehrere passende Leistungen – bitte auswählen.</p>}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {review.notes.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Weitere Angaben</CardTitle></CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {review.notes.map((n, i) => <li key={i}>{n.text}: „{n.evidence}“</li>)}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Rückfragen an den Kunden</CardTitle>
          <CardDescription>Nach Priorität. Zum Kopieren in deine E-Mail.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ol className="list-decimal space-y-1 pl-5 text-sm" data-testid="questions">
            {review.questions.map((q, i) => (
              <li key={i}>
                {q.text} {q.priority === 1 && <Badge variant="warning">wichtig</Badge>}
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(questionsText);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Kopiert" : "Rückfragen kopieren"}
          </Button>
        </CardContent>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={pending}>{pending ? "Übernehme …" : "Ausgewähltes als Entwurf übernehmen"}</Button>
        <span className="text-sm text-muted-foreground">Mengen werden danach aus den Maßen berechnet und müssen bestätigt werden.</span>
      </div>
    </div>
  );
}
