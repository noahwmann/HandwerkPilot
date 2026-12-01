# AngebotsPilot V1
- Plan: docs/PLAN.md. Stand: docs/STATUS.md.
- Nur den freigegebenen Meilenstein umsetzen.
- Die KI berechnet nie Preise, Mengen oder Summen.
- Fehlende Werte bleiben null. Nichts erfinden.
- Geld als Integer in Cent; Mengen als Dezimalzahl, nie mit Float rechnen.
- company_id kommt serverseitig aus der Sitzung, nie vom Client.
- Jede Tabelle mit Betriebsdaten hat RLS und Negativtests.
- Service-Role-Key nie im Client; nicht für normale Nutzeraktionen.
- Keine echten Kundendaten in Entwicklung, Tests oder Logs.
- Kein Button ohne Funktion. Keine Integration ohne Test als fertig melden.
- Fachregeln für Maler nur in src/trades/painting.
- UI auf Deutsch, Code auf Englisch.

@AGENTS.md
