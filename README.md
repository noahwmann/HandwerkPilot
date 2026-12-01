# AngebotsPilot V1

Angebote für Malerbetriebe: Anfragetext → KI-Analyse → Maße ergänzen → Kalkulation → Prüfung → Freigabe → PDF.
Plan: [`docs/PLAN.md`](docs/PLAN.md) · Stand: [`docs/STATUS.md`](docs/STATUS.md) · Regeln: [`CLAUDE.md`](CLAUDE.md)

## Voraussetzungen

- Node.js 22+
- Docker (für lokales Supabase)

## Lokal starten

```bash
npm ci
npm run db:start      # lokales Supabase (Postgres, Auth, Storage, Mailpit)
npm run env:local     # schreibt .env.local aus `supabase status`
npm run db:reset      # Migrationen + Demodaten (supabase/seed.sql)
npm run dev           # http://localhost:3000
```

- Demo-Login: `demo@example.test` / `demo-passwort-123` (nur lokale Demodaten)
- Bestätigungs- und Reset-E-Mails: Mailpit unter http://127.0.0.1:54324
- KI: Standard ist der Fake-Adapter (`AI_PROVIDER=fake`, ohne Netz). Für den echten Adapter in `.env.local`
  `AI_PROVIDER=anthropic` und `ANTHROPIC_API_KEY=…` setzen (Modell über `AI_MODEL`, Standard `claude-opus-5-5`).

## Prüfungen

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript strict
npm test              # Unit-Tests (Rechenkern, Referenzfälle, CSV, KI-Prüfung, PDF)
npm run test:db       # RLS-, Freigabe- und Versionstests gegen lokales Supabase
npm run build && npm run test:e2e   # Playwright, Desktop + Smartphone (frische DB: npm run db:reset)
npm run eval:ai       # echter KI-Adapter mit 30 synthetischen Anfragen (kostet API-Guthaben)
```

## Aufbau

```text
src/app             Seiten, Server Actions, Route Handler
src/core            Rechenkern (Cent, Dezimal, Rundung, Steuer, Rabatt), Angebotsstatus
src/trades/painting Formeln, Abzugsregeln, Herkunft, Malervorlage, Pflichtfragen
src/ai              RequestAnalyzer, Schema, Fake-/Claude-Adapter, Prompt, Belegprüfung
src/pdf             PDF-Vorlage
src/lib             Supabase-Clients, Auth, Validierung, Angebotsbewertung
supabase            Migrationen (RLS, Freigabe, Unveränderlichkeit), Seed mit Demodaten
tests               unit, db, e2e, ai (30 Testanfragen)
```

## Sicherheitsprinzipien

- Jede Tabelle mit Betriebsdaten hat RLS; zusammengesetzte Fremdschlüssel `(id, company_id)` verhindern Verweise auf fremde Betriebe.
- `company_id` wird per Datenbank-Default aus der Sitzung gesetzt, nie vom Client übernommen.
- Freigabe, Nummernvergabe und Versionen laufen in Datenbankfunktionen; Versionen sind per Trigger unveränderlich.
- Der Service-Role-Key wird nur für die Kontolöschung verwendet (`src/lib/supabase/admin.ts`).
- Dateien (Logo, PDFs) liegen in privaten Buckets; Download nur über kurzlebige signierte Links.

## Deployment (Kurzfassung)

1. Supabase-Projekt in einer EU-Region anlegen; `supabase link` und `supabase db push`.
2. In Supabase Auth: Site-URL und Redirect-URL `https://<domain>/auth/confirm` eintragen, SMTP für Anmelde-Mails konfigurieren.
3. Hosting (z. B. Node-Server oder Vercel) mit Umgebungsvariablen aus `.env.example`.
4. Löschfrist für Anfragetexte zusätzlich täglich per `pg_cron` ausführen: `select public.purge_expired_ai_requests();`
5. Vor echten Kundendaten die Punkte in `docs/PLAN.md` Abschnitt 5 erledigen.
