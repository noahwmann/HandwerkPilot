"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/form";
import { Alert, Badge } from "@/components/ui/misc";
import { parseCsv } from "@/lib/csv";
import { validateServiceRow } from "@/lib/validation/service";
import { formatCents } from "@/core/money";
import { UNIT_LABELS } from "@/trades/painting";
import { importServices, type ImportResult } from "../actions";

const TARGETS = [
  { key: "name", label: "Bezeichnung *", guess: /bezeichnung|name|leistung|titel/i },
  { key: "description", label: "Beschreibung", guess: /beschreibung|text|langtext/i },
  { key: "unit", label: "Einheit *", guess: /einheit|unit|me\b/i },
  { key: "price", label: "Nettopreis (€)", guess: /preis|price|netto|ep/i },
  { key: "tax_rate", label: "Steuersatz (%)", guess: /steuer|mwst|ust|tax/i },
  { key: "task_key", label: "Arbeit", guess: /arbeit|task|kategorie/i },
] as const;
type TargetKey = (typeof TARGETS)[number]["key"];

export function ImportWizard({ existingNames, defaultTaxRate }: { existingNames: string[]; defaultTaxRate: string }) {
  const [rows, setRows] = useState<string[][] | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [mapping, setMapping] = useState<Record<TargetKey, number>>({} as Record<TargetKey, number>);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    setResult(null);
    setFileError(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setFileError("Datei ist größer als 2 MB.");
    const text = await file.text();
    const parsed = parseCsv(text);
    if (parsed.length < 2) return setFileError("Die Datei enthält keine Datenzeilen (erste Zeile = Spaltenüberschriften).");
    setRows(parsed);
    const header = parsed[0];
    const m = {} as Record<TargetKey, number>;
    for (const t of TARGETS) m[t.key] = header.findIndex((h) => t.guess.test(h));
    setMapping(m);
  }

  const records = useMemo(() => {
    if (!rows) return [];
    return rows.slice(1).map((r) => {
      const rec: Record<string, string> = {};
      for (const t of TARGETS) rec[t.key] = mapping[t.key] >= 0 ? (r[mapping[t.key]] ?? "") : "";
      return rec;
    });
  }, [rows, mapping]);

  const preview = useMemo(() => {
    const existing = new Set(existingNames.map((n) => n.toLowerCase()));
    const inFile = new Map<string, number>();
    return records.map((rec, i) => {
      const res = validateServiceRow(rec, { taxRate: defaultTaxRate });
      const key = (rec.name ?? "").trim().toLowerCase();
      const dupFile = key && inFile.has(key) ? inFile.get(key)! : null;
      if (key && !inFile.has(key)) inFile.set(key, i + 2);
      return { line: i + 2, res, duplicate: key ? existing.has(key) || dupFile !== null : false };
    });
  }, [records, existingNames, defaultTaxRate]);

  const valid = preview.filter((p) => p.res.ok).length;
  const invalid = preview.length - valid;
  const dups = preview.filter((p) => p.res.ok && p.duplicate).length;

  function submit() {
    startTransition(async () => {
      setResult(await importServices(JSON.stringify(records), skipDuplicates));
    });
  }

  if (result?.ok) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-5">
          <Alert variant="success">
            {result.imported} Leistung(en) importiert{result.skipped ? `, ${result.skipped} Dublette(n) übersprungen` : ""}.
          </Alert>
          {!!result.rowErrors?.length && (
            <Alert variant="warning">
              {result.rowErrors.length} Zeile(n) nicht importiert:{" "}
              {result.rowErrors.map((r) => `Zeile ${r.row} (${r.errors.join(", ")})`).join("; ")}
            </Alert>
          )}
          <Link href="/app/services" className="text-sm text-primary hover:underline">Zum Katalog</Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>1. Datei wählen</CardTitle>
          <CardDescription>
            CSV mit Spaltenüberschriften, Trennzeichen Semikolon oder Komma. Preise mit deutschem Dezimalkomma (z. B. 8,50).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input type="file" accept=".csv,text/csv" aria-label="CSV-Datei" onChange={(e) => onFile(e.target.files?.[0])} />
          {fileError && <Alert variant="error">{fileError}</Alert>}
        </CardContent>
      </Card>

      {rows && (
        <Card>
          <CardHeader>
            <CardTitle>2. Spalten zuordnen</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            {TARGETS.map((t) => (
              <Field key={t.key} label={t.label} htmlFor={`map-${t.key}`}>
                <Select
                  id={`map-${t.key}`}
                  value={mapping[t.key] ?? -1}
                  onChange={(e) => setMapping({ ...mapping, [t.key]: Number(e.target.value) })}
                >
                  <option value={-1}>– nicht vorhanden –</option>
                  {rows[0].map((h, i) => (
                    <option key={i} value={i}>{h || `Spalte ${i + 1}`}</option>
                  ))}
                </Select>
              </Field>
            ))}
          </CardContent>
        </Card>
      )}

      {rows && (
        <Card>
          <CardHeader>
            <CardTitle>3. Vorschau</CardTitle>
            <CardDescription>
              {valid} gültig · {invalid} fehlerhaft · {dups} mögliche Dublette(n). Fehlerhafte Zeilen werden nicht importiert und nicht verändert.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-[28rem] overflow-auto rounded border border-border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted text-left">
                  <tr>
                    <th className="px-3 py-2">Zeile</th>
                    <th className="px-3 py-2">Bezeichnung</th>
                    <th className="px-3 py-2">Einheit</th>
                    <th className="px-3 py-2 text-right">Preis</th>
                    <th className="px-3 py-2">Hinweis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {preview.map((p) => (
                    <tr key={p.line} className={p.res.ok ? "" : "bg-destructive/5"}>
                      <td className="px-3 py-1.5 tabular-nums">{p.line}</td>
                      <td className="px-3 py-1.5">{p.res.ok ? p.res.value.name : records[p.line - 2].name}</td>
                      <td className="px-3 py-1.5">{p.res.ok ? UNIT_LABELS[p.res.value.unit] : records[p.line - 2].unit}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">
                        {p.res.ok ? formatCents(p.res.value.net_price_cents) : records[p.line - 2].price}
                      </td>
                      <td className="px-3 py-1.5">
                        {!p.res.ok && <span className="text-destructive">{p.res.errors.join(" · ")}</span>}
                        {p.res.ok && p.duplicate && <Badge variant="warning">Dublette</Badge>}{" "}
                        {p.res.ok && p.res.warnings.map((w) => <span key={w} className="text-xs text-muted-foreground">{w}</span>)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
              Dubletten (gleiche Bezeichnung) überspringen
            </label>
            {result?.error && <Alert variant="error">{result.error}</Alert>}
            <Button onClick={submit} disabled={pending || valid === 0}>
              {pending ? "Importiere …" : `${valid} gültige Zeile(n) importieren`}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
