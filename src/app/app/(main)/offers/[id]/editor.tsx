"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Alert, Badge } from "@/components/ui/misc";
import { formatDecimalDe, parseDecimal } from "@/core/decimal";
import { centsToInput, formatCents, parseEuroToCents } from "@/core/money";
import { evaluateOffer, type EvalInput, type QuantitySource } from "@/lib/offer-eval";
import {
  MEASURE_SOURCES,
  SOURCE_LABELS,
  TASK_AREA,
  UNITS,
  UNIT_LABELS,
  type AreaKind,
  type MeasureSource,
  type OpeningRule,
  type TaskKey,
  type Unit,
} from "@/trades/painting";
import { confirmEstimate, confirmItem, saveDraft, unconfirmItem } from "../actions";

// ---------------------------------------------------------------------------
// Typen für den Editorzustand (Eingaben als Strings, deutsches Komma erlaubt)
// ---------------------------------------------------------------------------

type Dim = "length" | "width" | "height";
const DIMS: Array<[Dim, string]> = [["length", "Länge"], ["width", "Breite"], ["height", "Höhe"]];

export interface EditorRoom {
  id: string;
  name: string;
  length: string;
  lengthSource: MeasureSource;
  lengthConfirmed: boolean;
  width: string;
  widthSource: MeasureSource;
  widthConfirmed: boolean;
  height: string;
  heightSource: MeasureSource;
  heightConfirmed: boolean;
  openings: Array<{ key: string; kind: "door" | "window" | "other"; width: string; height: string; count: string }>;
}

export interface EditorItem {
  id: string;
  serviceId: string | null;
  roomId: string | null;
  areaKind: AreaKind | null;
  description: string;
  quantitySource: QuantitySource;
  quantity: string;
  quantityReason: string;
  unit: Unit;
  price: string;
  taxRate: string;
  confirmed: boolean;
}

export interface EditorHeader {
  customerId: string;
  title: string;
  description: string;
  validUntil: string;
  discountPercent: string;
}

export interface EditorProps {
  offerId: string;
  updatedAt: string;
  readOnly: boolean;
  header: EditorHeader;
  rooms: EditorRoom[];
  items: EditorItem[];
  customers: Array<{ id: string; name: string; company_name: string | null }>;
  services: Array<{ id: string; name: string; description: string | null; unit: Unit; net_price_cents: number | null; tax_rate: number | null; task_key: string | null }>;
  openingRule: OpeningRule;
  smallBusiness: boolean;
  defaultTaxRate: string;
}

const uid = () => crypto.randomUUID();
const toDec = (v: string) => (v.trim() === "" ? null : v.trim().replace(",", "."));

function priceCents(v: string): { cents: number | null; error: string | null } {
  try {
    return { cents: parseEuroToCents(v), error: null };
  } catch (e) {
    return { cents: null, error: (e as Error).message };
  }
}

export function OfferEditor(props: EditorProps) {
  const router = useRouter();
  const [header, setHeader] = useState(props.header);
  const [rooms, setRooms] = useState(props.rooms);
  const [items, setItems] = useState(props.items);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const ro = props.readOnly;

  const touch = () => {
    setDirty(true);
    setMessage(null);
  };

  // Sofortige Neuberechnung im Browser – identische Logik wie auf dem Server
  const evalInput: EvalInput = useMemo(
    () => ({
      rooms: rooms.map((r) => ({
        id: r.id, name: r.name || "Raum",
        length: r.lengthSource === "missing" ? null : toDec(r.length), lengthSource: r.lengthSource, lengthConfirmed: r.lengthConfirmed,
        width: r.widthSource === "missing" ? null : toDec(r.width), widthSource: r.widthSource, widthConfirmed: r.widthConfirmed,
        height: r.heightSource === "missing" ? null : toDec(r.height), heightSource: r.heightSource, heightConfirmed: r.heightConfirmed,
        openings: r.openings.map((o) => ({ kind: o.kind, width: o.width, height: o.height, count: Number(o.count) || 0 })),
      })),
      items: items.map((i) => ({
        id: i.id, description: i.description, roomId: i.roomId, areaKind: i.areaKind, quantitySource: i.quantitySource,
        quantity: toDec(i.quantity), quantityReason: i.quantityReason, unit: i.unit,
        unitPriceCents: priceCents(i.price).cents, taxRate: toDec(i.taxRate), confirmed: i.confirmed,
      })),
      openingRule: props.openingRule,
      smallBusiness: props.smallBusiness,
      discountPercent: toDec(header.discountPercent),
      customerId: header.customerId || null,
    }),
    [rooms, items, header, props.openingRule, props.smallBusiness],
  );
  const evaluation = useMemo(() => evaluateOffer(evalInput), [evalInput]);

  // ----- Änderungen ------------------------------------------------------
  function updateRoom(id: string, patch: Partial<EditorRoom>, measuresChanged = false) {
    touch();
    setRooms((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    if (measuresChanged) {
      // Nach Maßänderungen verfällt die Bestätigung betroffener Positionen
      setItems((is) => is.map((i) => (i.roomId === id && i.quantitySource !== "manual" ? { ...i, confirmed: false } : i)));
    }
  }

  function setMeasure(room: EditorRoom, dim: Dim, value: string) {
    const sourceKey = `${dim}Source` as const;
    const patch: Partial<EditorRoom> = { [dim]: value, [`${dim}Confirmed`]: false } as Partial<EditorRoom>;
    if (room[sourceKey] === "missing" && value.trim() !== "") patch[sourceKey] = "measured";
    if (value.trim() === "") patch[sourceKey] = "missing";
    updateRoom(room.id, patch, true);
  }

  function setSource(room: EditorRoom, dim: Dim, source: MeasureSource) {
    const patch = { [`${dim}Source`]: source, [`${dim}Confirmed`]: false } as Partial<EditorRoom>;
    if (source === "missing") (patch as Record<string, unknown>)[dim] = "";
    updateRoom(room.id, patch, true);
  }

  function addRoom() {
    touch();
    setRooms((rs) => [
      ...rs,
      {
        id: uid(), name: `Raum ${rs.length + 1}`,
        length: "", lengthSource: "missing", lengthConfirmed: false,
        width: "", widthSource: "missing", widthConfirmed: false,
        height: "", heightSource: "missing", heightConfirmed: false,
        openings: [],
      },
    ]);
  }

  function removeRoom(id: string) {
    const affected = items.filter((i) => i.roomId === id);
    if (affected.length && !confirm(`${affected.length} Position(en) hängen an diesem Raum und werden ebenfalls entfernt. Fortfahren?`)) return;
    touch();
    setRooms((rs) => rs.filter((r) => r.id !== id));
    setItems((is) => is.filter((i) => i.roomId !== id));
  }

  function updateItem(id: string, patch: Partial<EditorItem>, invalidates = false) {
    touch();
    setItems((is) => is.map((i) => (i.id === id ? { ...i, ...patch, ...(invalidates ? { confirmed: false } : {}) } : i)));
  }

  function addItem(serviceId: string, roomId: string, areaKind: AreaKind | "") {
    const service = props.services.find((s) => s.id === serviceId);
    const calculated = !!roomId && !!areaKind;
    const room = rooms.find((r) => r.id === roomId);
    touch();
    setItems((is) => [
      ...is,
      {
        id: uid(),
        serviceId: service?.id ?? null,
        roomId: roomId || null,
        areaKind: calculated ? (areaKind as AreaKind) : null,
        description: service
          ? `${service.name}${service.description ? `\n${service.description}` : ""}`
          : "Freie Position",
        quantitySource: calculated ? "calculated" : "manual",
        quantity: "",
        quantityReason: "",
        unit: calculated ? "m2" : (service?.unit ?? "stk"),
        // Preise werden beim Einfügen kopiert
        price: centsToInput(service?.net_price_cents ?? null),
        taxRate: String(service?.tax_rate ?? props.defaultTaxRate).replace(".", ","),
        confirmed: false,
      },
    ]);
    if (room && calculated && service && service.unit !== "m2") {
      setMessage({ kind: "error", text: `Hinweis: „${service.name}“ ist im Katalog nicht in m² angelegt; die Position rechnet in m².` });
    }
  }

  function move(id: string, dir: -1 | 1) {
    touch();
    setItems((is) => {
      const idx = is.findIndex((i) => i.id === id);
      const j = idx + dir;
      if (j < 0 || j >= is.length) return is;
      const copy = [...is];
      [copy[idx], copy[j]] = [copy[j], copy[idx]];
      return copy;
    });
  }

  // ----- Server ------------------------------------------------------------
  function save() {
    const priceErrors = items.map((i) => priceCents(i.price).error).filter(Boolean);
    if (priceErrors.length) {
      setMessage({ kind: "error", text: priceErrors.join(" · ") });
      return;
    }
    startTransition(async () => {
      const res = await saveDraft(props.offerId, props.updatedAt, {
        header: {
          customer_id: header.customerId || null,
          title: header.title,
          description: header.description,
          valid_until: header.validUntil || null,
          discount_percent: header.discountPercent.replace(",", ".") || "0",
        },
        rooms: rooms.map((r) => ({
          id: r.id,
          name: r.name,
          length: { value: r.lengthSource === "missing" ? null : r.length, source: r.lengthSource },
          width: { value: r.widthSource === "missing" ? null : r.width, source: r.widthSource },
          height: { value: r.heightSource === "missing" ? null : r.height, source: r.heightSource },
          openings: r.openings.map((o) => ({ kind: o.kind, width: o.width, height: o.height, count: Number(o.count) || 0 })),
        })),
        items: items.map((i) => ({
          id: i.id,
          service_id: i.serviceId,
          room_id: i.roomId,
          area_kind: i.areaKind,
          description: i.description,
          quantity_source: i.quantitySource,
          quantity: i.quantitySource === "calculated" ? null : i.quantity || null,
          quantity_reason: i.quantityReason || null,
          unit: i.unit,
          unit_price_cents: priceCents(i.price).cents,
          tax_rate: i.taxRate || null,
        })),
      });
      if (res.error) {
        setMessage({ kind: "error", text: res.error });
        return;
      }
      setDirty(false);
      setMessage({ kind: "success", text: "Gespeichert. Der Server hat alle Mengen neu berechnet." });
      router.refresh();
    });
  }

  function run(fn: () => Promise<{ error?: string }>) {
    startTransition(async () => {
      const res = await fn();
      if (res.error) setMessage({ kind: "error", text: res.error });
      else router.refresh();
    });
  }

  const totals = evaluation.totals;
  const customerOptions = props.customers;

  return (
    <div className="space-y-6">
      {message && <Alert variant={message.kind === "error" ? "error" : "success"}>{message.text}</Alert>}

      {/* Kopf ------------------------------------------------------------ */}
      <Card>
        <CardHeader>
          <CardTitle>Angebot</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Kunde" htmlFor="customer">
            <div className="flex gap-2">
              <Select id="customer" value={header.customerId} disabled={ro} onChange={(e) => { touch(); setHeader({ ...header, customerId: e.target.value }); }}>
                <option value="">– Kunde wählen –</option>
                {customerOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}{c.company_name ? ` (${c.company_name})` : ""}</option>
                ))}
              </Select>
              {!ro && (
                <Link className="shrink-0 self-center text-sm text-primary hover:underline" href={`/app/customers/new?returnTo=/app/offers/${props.offerId}`}>
                  Neu
                </Link>
              )}
            </div>
          </Field>
          <Field label="Titel" htmlFor="title">
            <Input id="title" value={header.title} disabled={ro} onChange={(e) => { touch(); setHeader({ ...header, title: e.target.value }); }} />
          </Field>
          <Field label="Einleitungstext" htmlFor="description" className="sm:col-span-2">
            <Textarea id="description" value={header.description} disabled={ro} onChange={(e) => { touch(); setHeader({ ...header, description: e.target.value }); }} />
          </Field>
          <Field label="Gültig bis" htmlFor="valid_until">
            <Input id="valid_until" type="date" value={header.validUntil} disabled={ro} onChange={(e) => { touch(); setHeader({ ...header, validUntil: e.target.value }); }} />
          </Field>
          <Field label="Rabatt auf alle Positionen in %" htmlFor="discount">
            <Input id="discount" inputMode="decimal" value={header.discountPercent} disabled={ro} onChange={(e) => { touch(); setHeader({ ...header, discountPercent: e.target.value }); }} />
          </Field>
        </CardContent>
      </Card>

      {/* Räume ----------------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle>Räume und Maße</CardTitle>
          <CardDescription>
            Rechteckige Räume. Die Grundfläche ist nie automatisch die Wandfläche. Andere Raumformen: Fläche als manuelle Position mit Begründung.
            {props.openingRule === null && " Achtung: Abzugsregel für Öffnungen ist noch nicht eingerichtet (Einstellungen)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rooms.length === 0 && <p className="text-sm text-muted-foreground">Noch keine Räume.</p>}
          {rooms.map((room) => {
            const areas = evaluation.rooms[room.id];
            return (
              <div key={room.id} className="rounded-md border border-border p-4" data-testid="room">
                <div className="mb-3 flex items-center gap-2">
                  <Input aria-label="Raumname" value={room.name} disabled={ro} onChange={(e) => updateRoom(room.id, { name: e.target.value })} className="max-w-xs font-medium" />
                  {!ro && <Button variant="ghost" size="sm" onClick={() => removeRoom(room.id)}>Entfernen</Button>}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {DIMS.map(([dim, label]) => {
                    const source = room[`${dim}Source`];
                    const confirmedEst = room[`${dim}Confirmed`];
                    return (
                      <div key={dim} className="space-y-1">
                        <label className="text-xs font-medium" htmlFor={`${room.id}-${dim}`}>{label} (m)</label>
                        <div className="flex gap-1">
                          <Input id={`${room.id}-${dim}`} inputMode="decimal" value={room[dim]} disabled={ro} onChange={(e) => setMeasure(room, dim, e.target.value)} placeholder="fehlt" />
                          <Select aria-label={`Herkunft ${label}`} value={source} disabled={ro} onChange={(e) => setSource(room, dim, e.target.value as MeasureSource)} className="w-36">
                            {MEASURE_SOURCES.map((s) => (
                              <option key={s} value={s}>{SOURCE_LABELS[s]}</option>
                            ))}
                          </Select>
                        </div>
                        {source === "estimated" && (
                          confirmedEst ? (
                            <Badge variant="success">Schätzwert bestätigt</Badge>
                          ) : (
                            <div className="flex items-center gap-2">
                              <Badge variant="warning">Schätzwert</Badge>
                              {!ro && (
                                <Button
                                  size="sm" variant="outline" disabled={dirty || pending}
                                  title={dirty ? "Erst speichern" : undefined}
                                  onClick={() => run(() => confirmEstimate(props.offerId, room.id, dim))}
                                >
                                  Schätzung bestätigen
                                </Button>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 space-y-2">
                  <p className="text-xs font-medium">Öffnungen</p>
                  {room.openings.map((o) => (
                    <div key={o.key} className="flex flex-wrap items-center gap-2 text-sm">
                      <Select aria-label="Art" value={o.kind} disabled={ro} className="w-28" onChange={(e) => updateRoom(room.id, { openings: room.openings.map((x) => (x.key === o.key ? { ...x, kind: e.target.value as typeof o.kind } : x)) }, true)}>
                        <option value="door">Tür</option>
                        <option value="window">Fenster</option>
                        <option value="other">Sonstige</option>
                      </Select>
                      <Input aria-label="Breite" inputMode="decimal" value={o.width} disabled={ro} className="w-20" placeholder="B" onChange={(e) => updateRoom(room.id, { openings: room.openings.map((x) => (x.key === o.key ? { ...x, width: e.target.value } : x)) }, true)} />
                      ×
                      <Input aria-label="Höhe" inputMode="decimal" value={o.height} disabled={ro} className="w-20" placeholder="H" onChange={(e) => updateRoom(room.id, { openings: room.openings.map((x) => (x.key === o.key ? { ...x, height: e.target.value } : x)) }, true)} />
                      m, Anzahl
                      <Input aria-label="Anzahl" type="number" min={1} value={o.count} disabled={ro} className="w-16" onChange={(e) => updateRoom(room.id, { openings: room.openings.map((x) => (x.key === o.key ? { ...x, count: e.target.value } : x)) }, true)} />
                      {!ro && <Button variant="ghost" size="sm" onClick={() => updateRoom(room.id, { openings: room.openings.filter((x) => x.key !== o.key) }, true)}>×</Button>}
                    </div>
                  ))}
                  {!ro && (
                    <Button variant="outline" size="sm" onClick={() => updateRoom(room.id, { openings: [...room.openings, { key: uid(), kind: "window", width: "", height: "", count: "1" }] }, true)}>
                      Öffnung hinzufügen
                    </Button>
                  )}
                </div>

                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  {(["wall", "ceiling"] as const).map((k) => {
                    const a = areas?.[k];
                    return (
                      <div key={k} className="rounded bg-muted/50 px-3 py-2">
                        <span className="font-medium">{k === "wall" ? "Wandfläche netto" : "Deckenfläche"}: </span>
                        {a?.ok ? (
                          <span data-testid={`area-${k}`}>{formatDecimalDe(a.quantity)} m²{a.estimated && <Badge variant="warning" className="ml-2">geschätzt</Badge>}</span>
                        ) : (
                          <span className={a && !a.ok && a.kind === "error" ? "text-destructive" : "text-muted-foreground"}>{a && !a.ok ? a.message : "–"}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {!ro && <Button variant="outline" onClick={addRoom}>Raum hinzufügen</Button>}
        </CardContent>
      </Card>

      {/* Positionen ------------------------------------------------------ */}
      <Card>
        <CardHeader>
          <CardTitle>Positionen</CardTitle>
          <CardDescription>Eine Menge geht erst in die Summe ein, wenn sie aus bekannten Maßen entsteht und bestätigt ist.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.length === 0 && <p className="text-sm text-muted-foreground">Noch keine Positionen.</p>}
          {items.map((item, idx) => {
            const line = evaluation.lines[idx];
            const tl = totals?.lines[idx];
            const pErr = priceCents(item.price).error;
            const calc = item.quantitySource === "calculated";
            return (
              <div key={item.id} className="rounded-md border border-border p-3" data-testid="item">
                <div className="flex flex-col gap-3 lg:flex-row">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="mt-2 w-6 text-sm text-muted-foreground">{idx + 1}</span>
                      <Textarea aria-label="Positionstext" value={item.description} disabled={ro} className="min-h-16" onChange={(e) => updateItem(item.id, { description: e.target.value })} />
                    </div>
                    {item.roomId && (
                      <p className="pl-8 text-xs text-muted-foreground">
                        {rooms.find((r) => r.id === item.roomId)?.name} · {item.areaKind === "wall" ? "Wandfläche" : item.areaKind === "ceiling" ? "Deckenfläche" : ""}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[30rem]">
                    <div className="space-y-1">
                      <label className="text-xs font-medium" htmlFor={`${item.id}-qty`}>Menge</label>
                      {calc ? (
                        <div id={`${item.id}-qty`} className="flex h-10 items-center rounded-md bg-muted/50 px-3 text-sm tabular-nums" data-testid="qty">
                          {line?.quantity ? formatDecimalDe(line.quantity) : "–"}
                        </div>
                      ) : (
                        <Input id={`${item.id}-qty`} inputMode="decimal" value={item.quantity} disabled={ro} onChange={(e) => updateItem(item.id, { quantity: e.target.value }, true)} />
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium" htmlFor={`${item.id}-unit`}>Einheit</label>
                      <Select id={`${item.id}-unit`} value={item.unit} disabled={ro || calc} onChange={(e) => updateItem(item.id, { unit: e.target.value as Unit })}>
                        {UNITS.map((u) => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium" htmlFor={`${item.id}-price`}>EP netto €</label>
                      <Input id={`${item.id}-price`} inputMode="decimal" value={item.price} disabled={ro} placeholder="fehlt" onChange={(e) => updateItem(item.id, { price: e.target.value })} className={pErr ? "border-destructive" : ""} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium" htmlFor={`${item.id}-tax`}>{props.smallBusiness ? "USt. (entfällt)" : "USt. %"}</label>
                      <Input id={`${item.id}-tax`} inputMode="decimal" value={item.taxRate} disabled={ro || props.smallBusiness} onChange={(e) => updateItem(item.id, { taxRate: e.target.value })} />
                    </div>
                  </div>
                </div>

                {item.quantitySource === "override" && (
                  <div className="mt-2 pl-8">
                    <Field label="Begründung für geänderte Menge *" htmlFor={`${item.id}-reason`}>
                      <Input id={`${item.id}-reason`} value={item.quantityReason} disabled={ro} onChange={(e) => updateItem(item.id, { quantityReason: e.target.value })} />
                    </Field>
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2 pl-8 text-sm">
                  <span className="font-medium tabular-nums" data-testid="line-net">
                    {tl?.netCents !== null && tl?.netCents !== undefined ? formatCents(tl.netCents) : "–"}
                  </span>
                  {tl?.complete ? (
                    <Badge variant="success">vollständig</Badge>
                  ) : (
                    (tl?.openReasons ?? line?.issues ?? []).map((r) => <Badge key={r} variant={r === "Menge nicht bestätigt" ? "warning" : "danger"}>{r}</Badge>)
                  )}
                  {line?.estimated && <Badge variant="warning">geschätzte Grundlage</Badge>}
                  {pErr && <Badge variant="danger">{pErr}</Badge>}
                  <div className="ml-auto flex flex-wrap gap-1">
                    {!ro && !item.confirmed && (
                      <Button size="sm" disabled={dirty || pending || !line?.quantity} title={dirty ? "Erst speichern" : undefined} onClick={() => run(() => confirmItem(props.offerId, item.id))}>
                        Menge bestätigen
                      </Button>
                    )}
                    {!ro && item.confirmed && (
                      <Button size="sm" variant="ghost" disabled={dirty || pending} onClick={() => run(() => unconfirmItem(props.offerId, item.id))}>
                        Bestätigung zurücknehmen
                      </Button>
                    )}
                    {!ro && calc && (
                      <Button size="sm" variant="outline" onClick={() => updateItem(item.id, { quantitySource: "override", quantity: line?.computedQuantity?.replace(".", ",") ?? "" }, true)}>
                        Menge ändern
                      </Button>
                    )}
                    {!ro && item.quantitySource === "override" && (
                      <Button size="sm" variant="outline" onClick={() => updateItem(item.id, { quantitySource: "calculated", quantity: "", quantityReason: "" }, true)}>
                        Zurück zur Berechnung
                      </Button>
                    )}
                    {!ro && (
                      <>
                        <Button size="sm" variant="ghost" aria-label="Nach oben" onClick={() => move(item.id, -1)}>↑</Button>
                        <Button size="sm" variant="ghost" aria-label="Nach unten" onClick={() => move(item.id, 1)}>↓</Button>
                        <Button size="sm" variant="ghost" onClick={() => { touch(); setItems((is) => is.filter((i) => i.id !== item.id)); }}>Entfernen</Button>
                      </>
                    )}
                  </div>
                </div>
                {line?.trace && (
                  <details className="mt-1 pl-8 text-xs text-muted-foreground">
                    <summary className="cursor-pointer">Rechenweg</summary>
                    <pre className="mt-1 whitespace-pre-wrap font-sans">{line.trace}</pre>
                  </details>
                )}
              </div>
            );
          })}
          {!ro && <AddItem rooms={rooms} services={props.services} onAdd={addItem} />}
        </CardContent>
      </Card>

      {/* Summen und Freigabe --------------------------------------------- */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Offene Punkte</CardTitle>
          </CardHeader>
          <CardContent>
            {evaluation.blockers.length === 0 ? (
              <p className="text-sm text-success-foreground">Keine offenen Punkte. {dirty ? "Bitte speichern." : "Bereit zur Freigabe."}</p>
            ) : (
              <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="open-points">
                {evaluation.blockers.map((b) => <li key={b}>{b}</li>)}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Summe {totals && !totals.complete && <Badge variant="warning">unvollständig</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm tabular-nums" data-testid="totals">
            {evaluation.totalsError && <Alert variant="error">{evaluation.totalsError}</Alert>}
            {totals && (
              <>
                {totals.discountCents > 0 && (
                  <>
                    <Row label="Summe netto" value={formatCents(totals.netBeforeDiscountCents)} />
                    <Row label={`Rabatt ${formatDecimalDe(parseDecimal(header.discountPercent) ?? "0")} %`} value={`-${formatCents(totals.discountCents)}`} />
                  </>
                )}
                <Row label="Nettobetrag" value={formatCents(totals.netCents)} testId="net" />
                {!props.smallBusiness && totals.taxGroups.map((g) => (
                  <Row key={g.rate} label={`USt. ${formatDecimalDe(g.rate, 0)} %`} value={formatCents(g.taxCents)} />
                ))}
                {props.smallBusiness && <p className="text-xs text-muted-foreground">Kleinunternehmer: keine Umsatzsteuer.</p>}
                <Row label="Gesamtbetrag" value={formatCents(totals.grossCents)} bold testId="gross" />
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {!ro && (
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur">
          <Button onClick={save} disabled={pending || !dirty}>{pending ? "Speichere …" : "Speichern"}</Button>
          {dirty ? <span className="text-sm text-warning-foreground">Ungespeicherte Änderungen</span> : <span className="text-sm text-muted-foreground">Alles gespeichert</span>}
        </div>
      )}
    </div>
  );
}

function Row({ label, value, bold, testId }: { label: string; value: string; bold?: boolean; testId?: string }) {
  return (
    <div className={`flex justify-between ${bold ? "border-t border-border pt-1 font-semibold" : ""}`}>
      <span>{label}</span>
      <span data-testid={testId}>{value}</span>
    </div>
  );
}

function AddItem({
  rooms,
  services,
  onAdd,
}: {
  rooms: EditorRoom[];
  services: EditorProps["services"];
  onAdd: (serviceId: string, roomId: string, area: AreaKind | "") => void;
}) {
  const [serviceId, setServiceId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [area, setArea] = useState<AreaKind | "">("");
  const service = services.find((s) => s.id === serviceId);

  function pickService(id: string) {
    setServiceId(id);
    const s = services.find((x) => x.id === id);
    const suggested = s?.task_key ? TASK_AREA[s.task_key as TaskKey] : null;
    if (suggested && roomId) setArea(suggested);
    if (!suggested) setArea("");
  }

  return (
    <div className="rounded-md border border-dashed border-border p-3">
      <p className="mb-2 text-sm font-medium">Position hinzufügen</p>
      <div className="grid gap-2 sm:grid-cols-4">
        <Select aria-label="Leistung" value={serviceId} onChange={(e) => pickService(e.target.value)}>
          <option value="">Freie Position (ohne Katalog)</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({UNIT_LABELS[s.unit]}, {s.net_price_cents === null ? "kein Preis" : formatCents(s.net_price_cents)})
            </option>
          ))}
        </Select>
        <Select aria-label="Raum" value={roomId} onChange={(e) => { setRoomId(e.target.value); if (!e.target.value) setArea(""); else if (service?.task_key) setArea(TASK_AREA[service.task_key as TaskKey] ?? ""); }}>
          <option value="">Ohne Raum (Menge manuell)</option>
          {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </Select>
        <Select aria-label="Fläche" value={area} disabled={!roomId} onChange={(e) => setArea(e.target.value as AreaKind | "")}>
          <option value="">Menge manuell</option>
          <option value="wall">Wandfläche berechnen</option>
          <option value="ceiling">Deckenfläche berechnen</option>
        </Select>
        <Button variant="outline" onClick={() => { onAdd(serviceId, roomId, area); setServiceId(""); setArea(""); }}>
          Hinzufügen
        </Button>
      </div>
    </div>
  );
}
