import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";
import { validateServiceRow } from "@/lib/validation/service";

describe("CSV", () => {
  it("parst Semikolon, Anführungszeichen und Zeilenumbrüche", () => {
    const rows = parseCsv('Name;Preis\n"Wand; innen";"8,50"\n"Text mit ""Zitat""\nzweite Zeile";1\n');
    expect(rows).toEqual([["Name", "Preis"], ["Wand; innen", "8,50"], ['Text mit "Zitat"\nzweite Zeile', "1"]]);
  });

  it("erkennt Komma als Trenner und entfernt BOM", () => {
    expect(parseCsv("﻿a,b\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("schützt Export vor Formel-Injektion", () => {
    expect(toCsv([["=SUM(A1)", "ok"]])).toContain("'=SUM(A1)");
  });
});

describe("Leistungsimport", () => {
  const d = { taxRate: "19" };
  it("liest deutsches Dezimalkomma", () => {
    const r = validateServiceRow({ name: "Wand", unit: "m²", price: "8,50", tax_rate: "7 %" }, d);
    expect(r).toMatchObject({ ok: true, value: { net_price_cents: 850, unit: "m2", tax_rate: "7" } });
  });

  it("benennt Fehler und rundet nicht still", () => {
    const r = validateServiceRow({ name: "", unit: "Eimer", price: "8,505" }, d);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors).toHaveLength(3);
      expect(r.errors.join(" ")).toMatch(/Bezeichnung fehlt/);
      expect(r.errors.join(" ")).toMatch(/Einheit/);
      expect(r.errors.join(" ")).toMatch(/Nachkommastellen/);
    }
  });

  it("erlaubt fehlenden Preis mit Warnung", () => {
    const r = validateServiceRow({ name: "Decke", unit: "qm", price: "" }, d);
    expect(r.ok && r.warnings.length).toBe(1);
  });

  it("akzeptiert Arbeitsschlüssel als Schlüssel oder deutsche Bezeichnung", () => {
    expect(validateServiceRow({ name: "x", unit: "m2", task_key: "Decke streichen" }, d)).toMatchObject({ ok: true, value: { task_key: "ceiling_paint" } });
    expect(validateServiceRow({ name: "x", unit: "m2", task_key: "foo" }, d).ok).toBe(false);
  });
});
