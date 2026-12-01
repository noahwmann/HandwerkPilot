# Stand V1 – 01.12.2026

Abweichung von der Arbeitsweise im Plan: Auf ausdrücklichen Wunsch wurden alle Meilensteine M0–M7 und Teile von M8 in einem Durchgang umgesetzt statt einzeln freigegeben. Die Abnahmen bitte trotzdem je Meilenstein selbst prüfen.

## Prüfungen (lokal, alle grün)

| Prüfung | Ergebnis |
| --- | --- |
| `npm run lint` | grün |
| `npm run typecheck` | grün |
| `npm test` (Unit) | 44 Tests grün: Referenzfälle, Rundung, Steuer, Rabatt, Kleinunternehmer, CSV, KI-Schema/Belegprüfung, 30 Testanfragen, PDF |
| `npm run test:db` | 25 Tests grün: Mandantentrennung inkl. Dateien und fremder IDs, Freigabe, parallele Nummernvergabe, Unveränderlichkeit, Statuswechsel, Kontolöschung |
| `npm run test:e2e` | 5 grün, 1 übersprungen (CSV-Import nur Desktop): Kernablauf Desktop + Smartphone, manuelles Angebot Desktop + Smartphone, CSV-Import |
| `npm audit --omit=dev` | 0 Schwachstellen |

## Meilensteine

| | Stand | Anmerkung |
| --- | --- | --- |
| M0 Grundgerüst | erledigt | CI-Workflow (`.github/workflows/ci.yml`) geschrieben, aber noch nicht auf GitHub gelaufen |
| M1 Konto und Mandantentrennung | erledigt | E-Mail-Bestätigung lokal über Mailpit getestet; Passwort-Reset nur manuell, nicht automatisiert getestet |
| M2 Kunden, Katalog, Startvorlage | erledigt | Beispiel-CSV `tests/fixtures-leistungen.csv` |
| M3 Rechenkern | erledigt | alle Referenzfälle aus Abschnitt 5 als Tests |
| M4 Manuelles Angebot | erledigt | Bestätigungen sind eigene Server-Aktionen und nur ohne ungespeicherte Änderungen möglich |
| M5 Freigabe, Version, PDF | erledigt | PDF mit 40 Positionen (mehrseitig) und Entwurf mit Wasserzeichen angesehen |
| M6 KI-Analyse | teilweise | siehe Lücken: echter Adapter nicht gegen die API getestet |
| M7 Oberfläche und Datenrechte | erledigt | Löschverhalten: Kunden mit Angeboten nicht löschbar; Aufbewahrungsfristen als offene Rechtsfrage markiert |
| M8 Pilotbereitschaft | offen (Teile erledigt) | Security-Header/CSP, Upload-Prüfung (Magic Bytes, 2 MB, private Buckets), CSV-Formel-Injektionsschutz, Abhängigkeitsprüfung, Deployment-Kurzanleitung im README erledigt |

## Lücken (ehrlich)

- **Echter KI-Adapter nicht getestet.** Der Claude-Adapter (`src/ai/anthropic-adapter.ts`, Structured Output, Standardmodell `claude-opus-5-5`, serverseitiger Refusal-Fallback) kompiliert, wurde aber mangels API-Schlüssel nie gegen die API ausgeführt. Auswertung: `ANTHROPIC_API_KEY=… npm run eval:ai` (30 Anfragen, schreibt `test-results/ai-eval.json`). DoD-Punkt „Echter KI-Adapter mit synthetischen Daten getestet“ ist damit **offen**.
- **Trefferquote nur für den Fake-Adapter gemessen** (Regeln, kein Modell): wall_paint 18/24 (75 %), ceiling_paint 8/8, priming 3/3, crack_filling 3/3, other 3/3; 0 erfundene Maße, 0 Preisfelder. Das sagt nichts über die Qualität des echten Modells.
- **shadcn/ui:** Die Registry war aus der Entwicklungsumgebung nicht erreichbar; die wenigen Komponenten (Button, Card, Input, Badge …) sind im shadcn-Stil von Hand in `src/components/ui` geschrieben.
- **M8 offen:** Staging-Umgebung, Backup/Wiederherstellungstest, Fehlerüberwachung (ohne Anfragetexte) und geplanter Lauf der Löschfrist per `pg_cron` fehlen. Die Löschfrist wird derzeit bei Dashboard-Aufruf und vor jeder Analyse angewendet.
- **Freigabe und PDF:** Das PDF wird direkt nach der Freigabe erzeugt. Scheitert das, existiert die Version ohne PDF; im Angebot gibt es dann „PDF erzeugen“ (gleicher Snapshot).
- **Snapshot-Prüfung:** Die Datenbank prüft bei der Freigabe Mindestbedingungen (Positionen vollständig und bestätigt, Schätzwerte bestätigt, Bearbeitungsstand), den Snapshot selbst erstellt der Server. Ein Nutzer könnte per direktem API-Aufruf einen abweichenden Snapshot für seinen eigenen Betrieb speichern.
- **E2E-Tests** brauchen eine frische Datenbank (`npm run db:reset`), weil der CSV-Test den Demo-Katalog verändert.
- **Passwort-Reset** und Logo-Upload in der Oberfläche nicht per E2E getestet (Logo-Speicher-Rechte per DB-Test).
- Abzugsregeln (VOB/C, DIN 18363), Steuer-/Kleinunternehmer-Hinweis, PDF-Pflichtangaben, Impressum und Datenschutz sind **nicht fachlich geprüft** (Platzhalter deutlich markiert).

## Benötigte Zugänge für die nächsten Schritte

- Anthropic-API-Schlüssel (für `npm run eval:ai` und den Pilotbetrieb), vorher Anbieterprüfung laut Plan Abschnitt 5
- Supabase-Projekt (EU-Region) für Staging und Produktion, SMTP für Anmelde-Mails
- Hosting und Fehlerüberwachung
