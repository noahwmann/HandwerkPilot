# AngebotsPilot AI – Implementationsplan V1

Quelle: Claude-Docs-Dokument „AngebotsPilot AI – Implementationsplan V1“ (Stand 01.12.2026). Bei Widersprüchen gilt diese Datei.

## 1. Umfang und Arbeitsweise

V1 deckt genau einen Ablauf für Malerbetriebe ab: Anfragetext → KI-Analyse → Maße ergänzen → Kalkulation → Prüfung → Freigabe → PDF. Die Plattform bleibt für weitere Gewerke erweiterbar.

| Bereich | In V1 | Nicht in V1 |
| --- | --- | --- |
| Eingabe | Freitext, auch kopierte E-Mails und Nachrichten | PDF, Bilder, Sprache |
| Gewerk | Maler: Wände, Decken, manuelle Zusatzpositionen | Fassade, Lackierarbeiten, andere Gewerke |
| Stammdaten | Unternehmen, Kunden, Leistungskatalog, CSV-Import | Datanorm, GAEB |
| Angebot | Editor, Freigabe, unveränderliche Version, PDF | E-Mail-Versand, Rechnung, E-Rechnung |
| Konto | Ein Inhaber je Betrieb | Einladungen, Rollenverwaltung |
| Geschäft | Landingseite mit Anmeldung zum Pilot | Abos, Zahlung, Tariflimits |
| Extras | Rückfragen zum Kopieren | KI-Chat, KI-Qualitätsprüfung, Statistiken |

Gegenüber dem Briefing ist V1 bewusst kleiner. Versionierung rückt nach vorn, weil freigegebene Angebote nachvollziehbar bleiben müssen. Betriebsinterviews laufen parallel; die Nachfrage ist noch nicht belegt.

### So nutzt du den Plan

1. Plan als `docs/PLAN.md`, Briefing als `docs/BRIEFING.md` ablegen.
2. Claude Code im Planungsmodus starten.
3. Immer nur einen Meilenstein freigeben. Abnahme selbst prüfen, bevor der nächste beginnt.

```text
Plane Meilenstein M<Nr> aus docs/PLAN.md und warte auf Freigabe.
Setze danach nur diesen Meilenstein um. Führe Lint, Typprüfung und Tests aus.
Berichte: erledigt, getestet (mit Ausgabe), offen, benötigte Zugänge.
Aktualisiere docs/STATUS.md.
```

## 2. Technik, Regeln und Datenmodell

V1 ist eine einzelne Next.js-Anwendung mit Supabase. Versionen werden per Lockfile fixiert.

| Aufgabe | Wahl |
| --- | --- |
| Oberfläche und Server | Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui |
| Daten, Login, Dateien | Supabase in einer EU-Region, SQL-Migrationen, Row Level Security (RLS) |
| Validierung | Zod |
| KI | Eigene Schnittstelle `RequestAnalyzer`; Fake-Adapter für Tests, ein echter Anbieter |
| PDF | @react-pdf/renderer |
| Tests | Vitest, Datenbanktests gegen lokales Supabase, Playwright |

Regeln: siehe `CLAUDE.md`.

### Struktur

```text
src/app             Seiten und Server Actions
src/core            Kalkulation, Angebotsstatus (ohne Framework-Code)
src/trades/painting Pflichtfragen, Formeln, Vorlagen, Prüfregeln
src/ai              Schnittstelle, Schema, Adapter, Prompt
src/pdf             PDF-Vorlage
supabase            Migrationen, Seed mit markierten Demodaten
tests               unit, db, e2e
```

### Datenmodell

| Tabelle | Wichtige Felder |
| --- | --- |
| companies | name, Anschrift, Steuerangaben, logo_path |
| company_members | company_id, user_id, role (V1: owner) |
| company_settings | default_tax_rate, small_business, payment_terms, validity_days, opening_rule, next_offer_number |
| customers | company_id, Name, Firma, Kontakt, Anschrift, Notizen |
| services | company_id, trade, name, description, unit, net_price_cents (nullable), tax_rate, task_key, active |
| offers | company_id, customer_id, offer_number, status, title, description, valid_until |
| rooms | company_id, offer_id, name, length, width, height, jeweils mit Herkunft |
| openings | company_id, room_id, kind, width, height, count |
| offer_items | company_id, offer_id, service_id, description, quantity, unit, unit_price_cents, tax_rate, quantity_source, calculation_trace, confirmed_at, position |
| offer_versions | company_id, offer_id, version_number, snapshot, pdf_path, approved_by, approved_at |
| ai_requests | company_id, user_id, input_text, output, status, model, token_usage, created_at |

Der Nettopreis einer Leistung enthält alles, was diese Position abrechnet. Getrennte Material- und Lohnkalkulation folgt später. Zugehörigkeiten werden auch per Fremdschlüssel abgesichert, damit kein Datensatz auf Daten eines anderen Betriebs zeigt.

## 3. Malermodul und Kalkulation

Eine Menge geht erst in die Summe ein, wenn sie aus bekannten Maßen entsteht und der Nutzer sie bestätigt. Die Grundfläche eines Raums ist nie automatisch die Wandfläche.

### Maße und Herkunft

- Pflichtmaße je rechteckigem Raum: Länge und Breite, für Wände zusätzlich die Höhe.
- Herkunft je Wert: `measured`, `customer_statement`, `estimated`, `missing`. Eine Änderung der Herkunft setzt der Nutzer, nie die KI.
- Andere Raumformen: Fläche manuell eingeben, mit Pflichtbegründung.
- Schätzwerte dürfen im Entwurf rechnen und sind sichtbar markiert. Vor der Freigabe bestätigt der Nutzer jeden einzeln; das PDF weist auf die geschätzte Grundlage hin.
- Rissspachtelung: Menge und Einheit gibt der Nutzer manuell ein.

### Formeln

```text
Wand brutto = 2 × (Länge + Breite) × Höhe
Wand netto  = Wand brutto − abzuziehende Öffnungen
Decke       = Länge × Breite
```

Die Abzugsregel wählt der Betrieb beim Einrichten: alle Öffnungen abziehen oder nur solche über einem eigenen Grenzwert in m² je Öffnung. Es gibt keine stille Voreinstellung. Aufmaßregeln nach VOB/C (DIN 18363) sind noch fachlich zu prüfen. Laibungen rechnet V1 nur als manuelle Position.

### Rechenregeln

- Fehlt Menge, Preis oder Steuersatz, bleibt die Position offen. Die Summe heißt dann „unvollständig“, die Freigabe ist gesperrt.
- Menge kaufmännisch auf 2 Nachkommastellen runden, dann Positionsnetto auf Cent.
- Steuer je Steuersatz auf die Nettosumme berechnen und auf Cent runden.
- Rabatt in V1: ein Prozentsatz auf alle Positionen, je Position auf Cent gerundet, vor der Steuer.
- Kleinunternehmer-Einstellung: keine Steuer ausweisen. Hinweistext und Steuersätze vor echter Nutzung steuerlich prüfen lassen.
- Preise werden beim Einfügen ins Angebot kopiert. Katalogänderungen ändern kein bestehendes Angebot.

### KI-Grenzen

Die KI liefert nur erkannte Arbeiten, genannte Angaben mit wörtlichem Beleg aus der Anfrage, fehlende Angaben und Rückfragen. Jede Arbeit bekommt einen `task_key` aus fester Liste: `wall_paint`, `ceiling_paint`, `priming`, `crack_filling`, `other`. Das Backend ordnet Leistungen über diesen Schlüssel zu; bei mehreren Treffern wählt der Nutzer.

- Das Zod-Schema ist strikt und enthält keine Preisfelder.
- Das Backend prüft, ob jeder Beleg im Anfragetext vorkommt. Das ersetzt die Prüfung durch den Nutzer nicht.
- Pflichtfragen kommen aus dem Malermodul, auch wenn die KI sie übersieht.
- Bei ungültiger Antwort: ein neuer Versuch, danach manuelle Erfassung.
- Der Anfragetext gilt als Daten. Die KI erhält keine Werkzeuge und keinen Datenbankzugriff.
- Keine Konfidenzwerte als Qualitätsnachweis anzeigen.

### Angebotsstatus

`draft` → `approved` → `sent` → `accepted` oder `rejected`. „Versendet“ setzt der Nutzer manuell. Jede Freigabe erzeugt eine unveränderliche Version mit PDF. „Bearbeiten“ führt zurück zu `draft`; alte Versionen bleiben erhalten. Ein angenommenes Angebot wird nur dupliziert. „Abgelaufen“ ergibt sich aus `valid_until`.

## 4. Meilensteine

Die neun Meilensteine laufen nacheinander. Der Kern funktioniert ab M4 zuerst ohne KI.

- **M0 – Grundgerüst:** Projekt, Struktur, CLAUDE.md, `.env.example`, README; lokales Supabase, Lint, Typprüfung, Vitest, Playwright, CI. *Abnahme:* Frischer Checkout startet nach README, alle Prüfungen grün.
- **M1 – Konto und Mandantentrennung:** Registrierung, E-Mail-Bestätigung, Login, Passwort-Reset; Betrieb anlegen, Einstellungen, geschützter Logo-Upload; Migrationen und RLS für Betriebsdaten und Dateien. *Abnahme:* Betrieb B kann Daten und Dateien von A weder lesen noch ändern, auch nicht mit bekannter ID.
- **M2 – Kunden, Katalog, Startvorlage:** Kunden anlegen/suchen/bearbeiten/löschen; Leistungskatalog mit m², lfm, Stück, Stunde, Pauschale; Malervorlage **ohne Preise**; CSV-Import mit Spaltenzuordnung, Vorschau, Fehlern je Zeile, Dublettenhinweis, deutschem Dezimalkomma. *Abnahme:* Beispiel-CSV korrekt importiert, fehlerhafte Zeilen benannt und nicht still verändert.
- **M3 – Rechenkern:** Flächenformeln, Abzugsregeln, Herkunft, Rechenweg; Cent-Rechnung, Rundung, Rabatt, Steuer, Kleinunternehmer-Fall. *Abnahme:* Alle Referenzfälle aus Abschnitt 5 bestehen.
- **M4 – Manuelles Angebot:** Räume und Öffnungen, Leistungen zuordnen; Editor mit sofortiger Neuberechnung, Server rechnet beim Speichern erneut; Rechenweg, offene Punkte; manuell geänderte Mengen mit Begründung; nach Maßänderungen verfällt die Bestätigung. *Abnahme:* Angebot entsteht vollständig ohne KI, fehlende Werte sichtbar.
- **M5 – Freigabe, Version, PDF:** Serverseitige Freigabeprüfung und Statuswechsel; lückenlose Angebotsnummer je Betrieb, sicher bei parallelen Anfragen; Snapshot samt Kunden- und Firmendaten, Datenbank verbietet Änderungen; eine PDF-Vorlage, privat gespeichert, kurzlebiger Download-Link; Entwurfsvorschau mit Wasserzeichen. *Abnahme:* Nach Änderungen an Katalog, Kunde oder Angebot bleibt die alte Version samt PDF unverändert.
- **M6 – KI-Analyse:** Schema, Fake-Adapter, echter Adapter, Prompt in versionierter Datei; Prüfansicht (Original neben erkannten Angaben, Übernahme nur per Bestätigung); Rückfragen nach Priorität, kopierbar; Ratenlimit, Zeitlimit, Längenbegrenzung, Tokenverbrauch; 30 erfundene Testanfragen. *Abnahme:* In allen 30 Fällen keine erfundenen Maße und keine Preise, Trefferquote je Arbeit berichtet, bei KI-Ausfall manuell weiter.
- **M7 – Oberfläche und Datenrechte:** Dashboard; Angebotsliste mit Suche, Filter, Duplizieren; Landingseite ohne erfundene Zahlen, Platzhalter für Impressum/Datenschutz; Datenexport (JSON/CSV), Löschfunktion für Kunden und Konto; konfigurierbare Löschfrist; leere Zustände, Fehler, Ladeanzeigen, Smartphone-Ansicht. *Abnahme:* Kernablauf auf Desktop und Smartphone-Breite; Löschverhalten dokumentiert; Aufbewahrungsfristen als offene Rechtsfrage markiert.
- **M8 – Pilotbereitschaft:** Staging, getrennte Umgebungen, Backup und getestete Wiederherstellung; Fehlerüberwachung ohne Anfragetexte und Kundendaten; Security-Header, Prüfung von Rechten, Uploads, CSV-Export und Abhängigkeiten; Deployment-Anleitung. *Abnahme:* Alle Tests bestehen auf Staging.

## 5. Tests, Fertig-Kriterien und offene Punkte

### Referenzfälle

Raum 7,00 × 5,00 × 2,50 m, Wandfarbe 8,50 €/m², Steuersatz 19 % (Demodaten).

| Fall | Erwartung |
| --- | --- |
| Ohne Öffnungen | 60,00 m²; netto 510,00 €; Steuer 96,90 €; brutto 606,90 € |
| Tür 1,00 × 2,00 m und Fenster 2,00 × 1,50 m, alle abziehen | 55,00 m²; netto 467,50 € |
| Gleiche Öffnungen, Grenzwert 2,50 m² | nur Fenster abziehen: 57,00 m²; netto 484,50 € |
| Decke | 35,00 m² |
| Nur „35 m² Wohnzimmer“ bekannt | keine Wandfläche; Länge, Breite und Höhe fehlen |
| Bestätigte 40 m² manuell | netto 340,00 € |
| Preis fehlt | Position offen, Freigabe gesperrt |
| Öffnungen größer als Wandfläche | Eingabefehler |
| Schätzwert unbestätigt | Freigabe gesperrt |

Zusätzlich: Maße null oder negativ, Rundungsgrenzen, gemischte Steuersätze, Rabatt, doppelte Freigabe, verbotene Statuswechsel, fremde IDs, Anweisungen an die KI im Anfragetext.

### Definition of Done

- Playwright testet: Registrierung → Betrieb → Preise → Anfrage → Maße → Freigabe → PDF
- Lint, Typprüfung, Unit-, Datenbank- und E2E-Tests sind grün
- PDF mit langen Texten und mehreren Seiten wurde angesehen
- Echter KI-Adapter wurde mit synthetischen Daten getestet
- STATUS.md nennt Lücken ehrlich

### Vor echten Kundendaten

- KI-Anbieter wählen: Verarbeitungsort, Speicherdauer, Trainingsnutzung, AVV prüfen
- Verträge für alle Dienstleister, Datenschutzerklärung, Löschkonzept und Impressum fachlich prüfen lassen
- PDF-Pflichtangaben, Angebotsbindung, Steuerhinweise, Verbraucherfälle prüfen lassen
- Abzugsregeln und Malervorlage von einer Malerfachperson prüfen lassen

### Benötigte Zugänge

Lokal: Node.js und eine Container-Laufzeit für Supabase. Später: Supabase-Projekt, KI-API-Schlüssel, Hosting, E-Mail-Versand für Anmelde-Mails, Fehlerüberwachung. Schlüssel nur in Umgebungsvariablen, nie in Chat oder Repository.
