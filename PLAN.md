# PLAN: Automatisiertes Amazon-Affiliate-Marketing über Buffer (Markt: Deutschland)

> Stand der Recherche: 01.12.2026
> Status: **Nur Plan und Entwürfe.** Ohne deine ausdrückliche Freigabe wird nichts gepostet und nichts in deinen Accounts geändert.

---

## 0. Wichtig: Wie verlässlich sind die Quellen?

- Die Fakten stammen aus Websuchen vom 01.12.2026. Die Originalseiten von **Amazon PartnerNet** (partnernet.amazon.de) und **Buffer** (buffer.com, developers.buffer.com) konnte ich in meiner Arbeitsumgebung **nicht direkt öffnen**, weil der Netzwerkzugang dafür gesperrt ist. Ich kenne sie nur aus Suchergebnissen und Zusammenfassungen.
- Jede Faktenaussage hat eine Quelle (URL). Wo nur Blogs oder Foren als Quelle vorliegen, steht **„(Sekundärquelle)“**. Wo sich Quellen widersprechen oder ich etwas nicht prüfen konnte, steht **„⚠ prüfen“**.
- **Vor dem Start prüfst du bitte selbst** (ca. 30 Minuten): die PartnerNet-Teilnahmebedingungen und Richtlinien im eingeloggten Bereich, die Preisseite von Buffer und die Kanal-Übersicht in Buffer. Eine Checkliste dafür steht in Abschnitt 11, Woche 1.
- Ich bin kein Anwalt. Abschnitt 8 ist eine Checkliste und keine Rechtsberatung.

---

## 1. Machbarkeits-Check: Was geht wirklich kostenlos?

### 1.1 Kurzfassung

| Wunsch | Kostenlos machbar? | Ehrliche Einschätzung |
|---|---|---|
| Posten auf **allen** Buffer-Plattformen gleichzeitig | ❌ Nein | Der Free-Plan erlaubt **maximal 3 Kanäle**. |
| 3 Kanäle automatisch bespielen | ✅ Ja | Pro Kanal sind **10 Posts gleichzeitig** eingeplant. Das reicht für 1 Post pro Tag, wenn wir wöchentlich nachfüllen. |
| KI (Claude) direkt mit Buffer verbinden | ✅ Ja | Buffer hat seit Mai 2026 eine offizielle API und einen **MCP-Server**, laut Buffer in allen Plänen enthalten. |
| KI-Texte in Buffer | ✅ Ja | Der Buffer **AI Assistant** ist im Free-Plan enthalten. |
| Bilder | ✅ Weitgehend | Canva Free (über Buffer angebunden) und Gemini (Gratis-Kontingent). |
| Echte Amazon-Produktbilder und Preise automatisch | ❌ Anfangs nicht | Nur über die Amazon-API, und die bekommst du voraussichtlich erst nach den ersten Verkäufen. |
| Videos (Reels, TikTok, Shorts) per API | ❌ Nein | Laut Buffer-Community sind Video-Uploads über die öffentliche API nicht möglich. Videos lädst du in der Buffer-Oberfläche hoch. |
| Erster Kommentar mit Link (Instagram) | ❌ Nein | Nur in bezahlten Plänen. |
| Claude managt Buffer „vollautomatisch“ | ⚠ Teilweise | Claude erstellt Entwürfe in Buffer, sobald du eine Sitzung startest. Einen dauerhaft im Hintergrund laufenden Claude gibt es kostenlos nicht. Du gibst frei. Das ist ohnehin besser und regelkonform. |

### 1.2 Buffer Free-Plan: die Limits

- **3 Kanäle.** Pro Kanal **10 eingeplante Posts gleichzeitig**. Sobald ein Post veröffentlicht ist, wird ein Platz frei. Insgesamt gibt es **100 Ideen** im Ideen-Speicher. Quellen: https://support.buffer.com/article/595-features-available-on-each-buffer-plan, https://buffer.com/pricing
- **Lebenslanges Limit:** Pro Netzwerk kannst du höchstens 8 verschiedene Kanäle jemals verbinden, auch wenn du sie später trennst. Quelle: https://support.buffer.com/article/595-features-available-on-each-buffer-plan (Sekundär-Zusammenfassung)
- Im Free-Plan enthalten: **AI Assistant**, **Landingpage-Builder** („Start Page“, nützlich als Link-in-Bio), **Canva-Integration** und **Basis-Analytics mit 30 Tagen Verlauf**. Quellen: https://buffer.com/pricing, https://buffer.com/pricing.md, https://support.buffer.com/hc/en-us/articles/1500005350522
- **Nicht enthalten:** geplanter erster Kommentar (*First Comment*). Quelle: https://buffer.com/pricing (⚠ Eine Hilfe-Tabelle zeigt ein Häkchen. Die Preisseiten sagen „nicht enthalten“.)
- **Unterstützte Netzwerke** laut Buffer-Hilfe: Facebook, Instagram, LinkedIn, X, Pinterest, TikTok, YouTube (**nur Shorts**), Threads, Bluesky, Mastodon, Google Business Profile und Substack. Einige davon (TikTok, YouTube Shorts, Threads, Bluesky, Mastodon, Substack) gibt es nur in den **neueren Plänen**. ⚠ Prüfe das, wenn dein Buffer-Account älter ist. Quelle: https://support.buffer.com/articles/supported-channels-LM3P7Y4zsp
- **TikTok** wird laut einer Sekundärquelle eventuell nur per **Benachrichtigung** veröffentlicht: Du bekommst eine Erinnerung aufs Handy und postest selbst. ⚠ prüfen. Quelle: https://use-apify.com/blog/buffer-review

### 1.3 Ab wann lohnt sich ein Upgrade?

- **Buffer Essentials:** ab **6 $ pro Kanal und Monat** bei monatlicher Zahlung, laut Drittquellen 5 $ bei jährlicher Zahlung. Der Preis pro Kanal sinkt mit der Anzahl. Die Euro-Preise konnte ich nicht finden, ⚠ prüfe sie auf der Preisseite. Quellen: https://buffer.com/pricing, https://napoleoncat.com/blog/buffer-pricing/
- **Faustregel für dich:** Upgrade erst, wenn **alle drei** Punkte erfüllt sind:
  1. Die ersten **3 qualifizierten Verkäufe** sind da, das Amazon-Konto ist also endgültig freigegeben (siehe 1.4).
  2. Mindestens **2 Monate in Folge** verdienst du Provisionen, die die Kosten **deutlich** übersteigen. Beispiel: 3 zusätzliche Kanäle kosten etwa 18 $ im Monat. Upgrade, wenn die Provisionen über ca. 40 € pro Monat liegen.
  3. Ein vierter Kanal hat eine klare Begründung, etwa ein eigenes Publikum, das du auf den ersten drei Kanälen nicht erreichst.
- Kostenlose Alternative zum Upgrade: Kanäle **tauschen** statt hinzufügen. Achtung, dabei gilt das lebenslange Limit von 8 Kanälen pro Netzwerk.

### 1.4 Amazon PartnerNet (DE): die harten Fakten

- **Vorläufige Freigabe:** Innerhalb von **180 Tagen** brauchst du **3 qualifizierte Verkäufe**, sonst wird das Konto geschlossen. Eigene Käufe zählen nicht. Quellen (Sekundär): https://neilpatel.com/de/blog/amazon-partnernet-affiliate-umsaetze/, https://wiseppc.com/de/blog/amazon-affiliate-program/ (⚠ prüfe den genauen Wortlaut im PartnerNet)
- **Links:** Nur Amazon-formatierte Links mit deiner Partner-ID (Tag) werden vergütet. Quelle: https://affiliate-program.amazon.com/help/operating/policies
- **Verkürzte Links:** Erlaubt ist Amazons eigener Kürzer **amzn.to**. Kürzer, die verschleiern, dass der Link zu Amazon führt, sind nicht erlaubt. Quelle (Sekundär): https://app.urlgeni.us/blog/amazon-affiliate-polices-2024, https://conductatlas.com/platform/amazon-associates/amazon-associates-program-policies/provision/CA-P-064526/link-shortening-must-make-amazon-destination-clear/
- **Verboten:** Links in **E-Mails, Offline-Medien, E-Books** und in **privaten Nachrichten** (DMs) in sozialen Netzwerken. Quellen: https://associates.amazon.ca/help/node/topic/GQ5CMSPVXBXSFDFV, https://omr.com/de/reviews/contenthub/amazon-partnerprogramm
- **Social Media ist grundsätzlich erlaubt,** wenn du dich an Betriebsvereinbarung und Richtlinien hältst. **Jedes Profil muss mit vollständiger URL** in deinem Partnerkonto eingetragen sein. Quellen (Sekundär): https://app.urlgeni.us/blog/amazon-affiliate-polices-2024, https://usercentrics.com/guides/terms-of-service/amazon-affiliate-disclosure/
- **Preise:** Du darfst Preise nur anzeigen, wenn Amazon sie ausliefert oder wenn sie aus der **API** stammen, mit den dort geltenden Pflichten, z. B. Zeitstempel. Quelle: https://affiliate-program.amazon.com/gp/associates/help/operating/linking/
  → **Folge für uns:** In Posts schreiben wir **keine Preise**, sondern Formulierungen wie „aktuellen Preis auf Amazon prüfen“.
- **Bilder:** Amazon-Bilder sind geistiges Eigentum von Amazon bzw. der Hersteller. Du darfst sie nur über die von Amazon bereitgestellten Wege nutzen. Quelle: https://affiliate-program.amazon.com/help/operating/agreement
  → **Folge für uns:** **Keine Screenshots** und keine kopierten Produktfotos.
- **API:** PA-API 5.0 ist abgekündigt. Der Nachfolger heißt **Creators API** und nutzt OAuth 2.0. Quellen: https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation, https://affiliate-program.amazon.com/creatorsapi/docs/en-us/migrating-to-creatorsapi-from-paapi
  → Laut einem Forumsbeitrag braucht man für den Zugang **10 qualifizierte Verkäufe in 30 Tagen**. ⚠ Das ist unbestätigt. Quelle: https://wordpress.org/support/topic/support-for-amazon-creators-api/
  → **Folge für uns:** Die Planung funktioniert **ohne API**. Die Produkte wählst du von Hand aus und kopierst den Link über die SiteStripe-Leiste.
- **Mehrere Tracking-IDs** (eine pro Plattform) sind möglich. Quelle: https://affiliate-program.amazon.com/gp/associates/help/t5/a16, https://omr.com/de/reviews/contenthub/amazon-partnerprogramm
- **Provisionssätze:** stehen in der Gebührentabelle: https://partnernet.amazon.de/gp/associates/promo/advertisingfeeschedule. Die genauen Werte konnte ich nicht abrufen, ⚠ bitte vor der Nischenwahl ansehen.

### 1.5 Plattform-Regeln, die für Affiliate-Links entscheidend sind

| Plattform | Link klickbar? | Kennzeichnung | Quelle |
|---|---|---|---|
| **Pinterest** | ✅ Ja, direkt am Pin | Affiliate-Links sind erlaubt, wenn du sie offenlegst. Der Link muss zum Pin passen. Einige Kürzer werden nicht unterstützt, deshalb den vollen Amazon-Link nutzen. „Paid partnership“-Label nutzen. | https://create.pinterest.com/en-ca/blog/affiliate-marketing-link-basics/, https://www.shopify.com/blog/pinterest-affiliate-marketing |
| **Instagram** | ❌ Nicht in Beitragstexten. ✅ In der Bio (bis 5 Links) und in Stories (Link-Sticker) | Für Affiliate-Inhalte das Label „Bezahlte Partnerschaft“ verwenden, laut Sekundärquelle. Das geht nur mit Business- oder Creator-Konto. | https://www.kontentino.com/de/fragen-und-antworten/anklickbare-links-instagram-captions/, https://help.instagram.com/android-app/1109894795810258, https://www.lilachbullock.com/instagram-affiliate-program/ |
| **Facebook-Seite** | ✅ Ja | Wie bei Meta/Instagram (Branded-Content-Regeln) | https://help.instagram.com/android-app/1109894795810258 |
| **TikTok** | ❌ Nicht in Beschreibungen. Bio-Link nur mit Business-Konto oder ab ca. 1.000 Followern (⚠ unbestätigt) | Schalter „Kommerzielle Inhalte offenlegen“ aktivieren. **Verboten:** Automatisierung, um „große Mengen kommerzieller Inhalte zu verbreiten“. | https://smashballoon.com/de/how-to-add-a-link-in-tiktok-bio/, https://ads.tiktok.com/help/article/how-to-turn-on-the-commercial-content-disclosure-setting-in-tiktok, https://www.tiktok.com/community-guidelines/en/integrity-authenticity/ |
| **Threads, X, LinkedIn, Bluesky** | ✅ Ja (meist) | Allgemeine Werbekennzeichnung (Abschnitt 8) | Plattformspezifisch nicht recherchiert, ⚠ prüfen |

### 1.6 Meine Empfehlung für die 3 Gratis-Kanäle

1. **Pinterest.** Links sind direkt klickbar, Pins bleiben lange sichtbar, Nutzer sind in Kaufstimmung, und Pinterest erlaubt Affiliate-Links ausdrücklich.
2. **Instagram** (Creator-Konto). Hohe Reichweite. Der Link läuft über die **Buffer Start Page** in der Bio, die im Free-Plan enthalten ist.
3. **Facebook-Seite** *oder* **Threads**. Links sind klickbar und die Verwaltung läuft ebenfalls über Meta.

**TikTok und YouTube Shorts kommen später.** Gründe: Video lässt sich nicht per API automatisieren, TikTok verbietet automatisierte Massen-Werbeposts ausdrücklich, und der Bio-Link ist eingeschränkt. Sinnvoll ist das ab Phase 2 mit selbst gedrehten Kurzvideos.

---

## 2. Architektur

```mermaid
flowchart LR
    A[Du: Produktauswahl<br/>SiteStripe-Link mit Tracking-ID<br/>products.csv / Google Sheet] --> B[Claude via Buffer-MCP<br/>oder Claude-Chat]
    B --> C[Texte je Plattform<br/>Hook · Nutzen · CTA · Hashtags · Hinweis]
    B --> D[Bild-Briefing<br/>Canva-Vorlage / Gemini-Prompt]
    D --> E[Canva Free<br/>Brand-Vorlagen]
    C --> F[Compliance-Check<br/>check_posts.py]
    F --> G[Buffer: ENTWÜRFE / Ideen]
    E --> G
    G --> H{Deine Freigabe<br/>in Buffer}
    H -->|freigegeben| I[Buffer-Queue]
    I --> P1[Pinterest]
    I --> P2[Instagram]
    I --> P3[Facebook / Threads]
    P2 -.Link in Bio.-> S[Buffer Start Page<br/>mit Partner-Hinweis]
    S --> AM[Amazon.de]
    P1 --> AM
    P3 --> AM
    AM --> R[PartnerNet-Berichte<br/>je Tracking-ID]
    R --> K[Wöchentliche Auswertung<br/>durch Claude]
    K --> B
```

**Grundprinzip:** Die KI erzeugt Entwürfe. Du gibst frei. Buffer veröffentlicht. Die Auswertung fließt in die nächsten Entwürfe zurück.

---

## 3. Einrichtung Schritt für Schritt

### 3.1 Rechtliche Basis (vor allem anderen)
1. **Impressum anlegen.** Wer Affiliate-Links setzt, handelt in der Regel **geschäftsmäßig** und braucht ein Impressum nach § 5 DDG, auch ohne Gewerbe. Quellen: https://www.e-recht24.de/impressum/13078-impressum-auf-instagram.html, https://www.haendlerbund.de/de/leistungen/rechtssicherheit/agb-service/impressum/impressum-influencer
   - Kostenlose Lösung: das Impressum auf der **Buffer Start Page** oder einer kostenlosen Seite unterbringen und in jedem Profil verlinken.
   - ⚠ Gewerbeanmeldung und Steuer (Kleinunternehmerregelung) mit Finanzamt oder Steuerberatung klären. Das habe ich nicht recherchiert.
2. **Datenschutzerklärung** für die Landingpage, mit einem Abschnitt zum Amazon-Partnerprogramm. Vorlage: https://www.iubenda.com/de/help/27247-amazon-partnerprogramm-ergaenzungen-zur-datenschutzerklaerung/

### 3.2 Amazon PartnerNet
1. Auf https://partnernet.amazon.de registrieren.
2. Bei „Websites und mobile Apps“ **jedes Social-Profil mit vollständiger URL** eintragen. Profile, die du erst später anlegst, trägst du nach.
3. **Tracking-IDs anlegen**, eine pro Plattform. Beispiel-Schema, die Endung `-21` vergibt Amazon:
   - `deinname-pin-21` (Pinterest)
   - `deinname-ig-21` (Instagram / Start Page)
   - `deinname-fb-21` (Facebook oder Threads)
   - später `deinname-tt-21`, `deinname-yt-21`
4. Links nur über die **SiteStripe-Leiste** auf amazon.de erzeugen. Dort die passende Tracking-ID wählen und den Kurzlink (amzn.to) oder den vollen Link kopieren.
5. **Keine eigenen Käufe über eigene Links.** Keine Links per DM, E-Mail oder WhatsApp.

### 3.3 Buffer
1. Kostenloses Konto auf https://buffer.com anlegen.
2. Kanäle verbinden (Kanäle → Kanal hinzufügen). Anleitung: https://support.buffer.com/articles/connecting-your-channels-to-buffer-HvWLgAJvL9
   - Instagram vorher in der Instagram-App auf **Creator- oder Business-Konto** umstellen, sonst fehlen das Partnerschafts-Label und die Statistiken.
   - Für Pinterest ein **Business-Konto** und 3–5 Boards nach Nische anlegen.
3. **Start Page** in Buffer anlegen (Link-in-Bio). Inhalt:
   - Partner-Hinweis oben („Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.“ und „Alle Links sind Werbe-/Affiliate-Links“)
   - die aktuellen 5–10 Produkte, Links jeweils mit der Tracking-ID `-ig-21`
   - Links zu Impressum und Datenschutz
   - Die Start-Page-URL ebenfalls im PartnerNet eintragen.
4. **Posting-Zeitplan** pro Kanal: 1 Zeitfenster pro Tag zum Start (siehe Abschnitt 4.3).

### 3.4 KI-Anbindung: Claude ↔ Buffer (MCP)
Buffer betreibt einen offiziellen MCP-Server unter `https://mcp.buffer.com/mcp`. Damit kann Claude Kanäle lesen, Queue und Entwürfe ansehen, Posts planen und bearbeiten, Ideen speichern und Statistiken abrufen. Quellen: https://developers.buffer.com/guides/integrations/mcp.html, https://buffer.com/resources/buffer-api-is-here/

**Variante A: Claude.ai (Web oder Desktop)**
1. In Claude: Einstellungen → **Connectors** → „Benutzerdefinierten Connector hinzufügen“.
2. URL `https://mcp.buffer.com/mcp` eintragen.
3. Bei Buffer einloggen und Zugriff erlauben.
4. Test: „Liste meine Buffer-Kanäle auf.“

Quelle: https://buffer.com/de/integrations/claude, https://buffer.com/resources/how-to-post-on-social-media-from-claude/
⚠ Ob dein Claude-Tarif benutzerdefinierte Connectors erlaubt, habe ich nicht geprüft. Sieh in deinen Claude-Einstellungen nach.

**Variante B: Claude Code (Terminal)**
```bash
claude mcp add --transport http buffer https://mcp.buffer.com/mcp
# danach in einer Sitzung: /mcp → buffer → anmelden
```
Quelle: https://developers.buffer.com/guides/integrations/claude.md

**Variante C: ChatGPT.** Buffer nennt ChatGPT als unterstützten Client. Quelle: https://developers.buffer.com/guides/integrations/mcp.html. Eine Schritt-für-Schritt-Anleitung von Buffer für ChatGPT habe ich nicht gefunden, ⚠ prüfen.

**Variante D (immer kostenlos, ohne Connector):** Claude erzeugt die Texte im Chat, du kopierst sie in Buffer. Das dauert etwa 15 Minuten pro Woche.

**Sicherheitsregel für die MCP-Nutzung:** Claude legt **nur Entwürfe bzw. Ideen** an und plant nichts direkt ein. Das schreibe ich in jede Sitzung als ersten Satz (siehe Prompt P0 in Abschnitt 5).

**API-Grenzen, die du kennen solltest:**
- Medien müssen unter einer **öffentlichen URL** liegen. Ein direkter Datei-Upload ist nicht möglich. Quelle: https://developers.buffer.com/index.md (Sekundär-Zusammenfassung)
- **Videos** lassen sich über die öffentliche API nicht hochladen. Quelle: https://developers.buffer.com/roadmap
- Kostenlose Konten haben 1 API-Schlüssel. Quelle (Sekundär): https://buffer.com/resources/best-social-media-apis/
- → **Praktische Lösung:** Claude legt den Text-Entwurf an, du hängst in Buffer per Canva-Integration das Bild an. Das kostet 0 € und du brauchst kein Bild-Hosting.

### 3.5 Alternativen ohne MCP (zum Vergleich)

| Werkzeug | Gratis-Grenze | Eignung | Quelle |
|---|---|---|---|
| **Buffer MCP/API** | in allen Plänen | ⭐ erste Wahl | https://buffer.com/resources/buffer-api-is-here/ |
| Zapier | 100 Tasks pro Monat, nur 2-Schritt-Zaps | knapp, reicht für ca. 3 Posts pro Tag | https://zapier.com/blog/zapier-pricing/ |
| Make | 1.000 Operationen bzw. Credits pro Monat | gut für Sheet → Buffer | https://dev.to/devtoolpicks/zapier-vs-make-vs-n8n-in-2026-the-honest-comparison-for-solo-developers-1b46 (Sekundär) |
| n8n (selbst gehostet) | Software kostenlos, Server ca. 3–7 € pro Monat | flexibel, aber Technik nötig | https://dev.to/devtoolpicks/zapier-vs-make-vs-n8n-in-2026-the-honest-comparison-for-solo-developers-1b46 (Sekundär) |
| Browser-Automatisierung (Bots, die klicken) | — | ❌ **nicht empfohlen**: verstößt meist gegen die AGB und es droht eine Kontosperre | — |

---

## 4. Content-Strategie

### 4.1 Nischen (wähle 1–2 zum Start, nicht alle 5)

| # | Nische | Warum | Passende Formate |
|---|---|---|---|
| 1 | **Heimwerken & Werkzeug** (passt zu „HandwerkPilot“) | Erklärbare Produkte, Problem-Lösung-Inhalte, Pinterest liebt DIY, Saisonanlässe (Frühjahr, Garten, Weihnachten) | Anleitung-Pins, „5 Werkzeuge für …“-Karussell |
| 2 | **Küche & Haushaltshelfer** | Breite Zielgruppe, Alltagsprobleme, Bilder kann man selbst fotografieren | Rezept- und Trick-Pins, Vorher-Nachher |
| 3 | **Ordnung & Aufbewahrung** | Sehr visuell, starke Pinterest-Suche, Impulskauf | Raum-Ideen-Pins, Karussell |
| 4 | **Garten & Balkon** | Saisonal stark und planbar (Feb–Jul) | Saisonkalender-Pins |
| 5 | **Home-Office & Tech-Zubehör** | Wiederkehrende Käufe, Vergleichs-Content | Vergleichs-Karussell |

Kriterien für die Wahl: Du kennst dich aus oder besitzt Produkte, die du **selbst fotografieren** kannst. Die Provisionssätze der Kategorie in der Gebührentabelle prüfen. Möglichst keine Nischen mit Gesundheitsversprechen (Nahrungsergänzung, Medizinprodukte), weil dort zusätzliche Werberegeln gelten.

### 4.2 Content-Formate

| Format | Plattform | Aufbau |
|---|---|---|
| **Produkt-Pin** | Pinterest | Hochformat 2:3, Problem-Headline, 1 Produkt, Link direkt zu Amazon |
| **Listen-Pin** | Pinterest | „7 Helfer für …“ mit Link zur Start Page oder zum Top-Produkt |
| **Karussell** (5–7 Folien) | Instagram, Facebook | Folie 1 Hook → 2–5 Produkte/Tipps → letzte Folie: „Links in Bio“ + #Anzeige |
| **Reel-Skript** (15–30 s) | Instagram, später TikTok/Shorts | 0–2 s Hook, 3 Szenen Nutzen, CTA „Link in Bio“. Wird **selbst gefilmt**, Upload in der Buffer-App |
| **Kurztext** | Facebook, Threads | 2–4 Sätze, Tipp + Link + Hinweis |
| **Mehrwert-Post (ohne Link)** | alle | Anleitungen und Tipps ohne Produkt. Sie sorgen für Vertrauen und wirken nicht wie Spam |

**80/20-Regel:** Höchstens 1 von 3 Posts enthält einen Affiliate-Link. Der Rest ist Mehrwert. Das senkt das Spam-Risiko.

### 4.3 Posting-Frequenz (Start)

| Plattform | Frequenz | Hinweis |
|---|---|---|
| Pinterest | 1 Pin pro Tag | 10er-Queue reicht für 10 Tage |
| Instagram | 4 Posts pro Woche (2 Karussells, 1 Reel, 1 Einzelbild) | Stories manuell |
| Facebook / Threads | 4–5 pro Woche | |

Posting-Zeiten: Zum Start nutzen wir die **Zeitvorschläge von Buffer** bzw. zwei Testfenster (morgens und abends). Nach 4 Wochen legen wir die Zeiten anhand **deiner eigenen** Statistiken neu fest. Ich nenne bewusst keine pauschalen „besten Zeiten“, weil ich dafür keine belastbare Quelle habe.

### 4.4 Wochen-Kalender (30 Tage)

Legende: **M** = Mehrwert ohne Link, **A** = Affiliate-Post mit Link und Kennzeichnung, **R** = Reel (selbst gefilmt).

| Tag | Pinterest | Instagram | Facebook/Threads |
|---|---|---|---|
| 1 Mo | A: Produkt-Pin | M: Vorstellung / Worum geht's | M: Tipp |
| 2 Di | M: Anleitung-Pin | — | A: Kurztext Produkt 1 |
| 3 Mi | A: Listen-Pin | A: Karussell „5 Helfer für …“ | — |
| 4 Do | M: Checkliste-Pin | — | M: Frage an Community |
| 5 Fr | A: Produkt-Pin | R: Reel „Problem → Lösung“ | A: Kurztext Produkt 2 |
| 6 Sa | M: Inspirations-Pin | M: Einzelbild-Tipp | — |
| 7 So | M: Saison-Pin | — | M: Wochenrückblick |
| 8–14 | Wiederholung des Rhythmus, **neue** Produkte; Tag 10: Listen-Pin | Tag 10: Karussell „Fehler, die jeder macht“; Tag 12: Reel | Tag 9 + 12: A |
| 15–21 | wie oben; Tag 17: Vergleichs-Pin (ohne Preise!) | Tag 17: Karussell „Vergleich A vs. B“; Tag 19: Reel | Tag 16 + 19: A |
| 22–28 | wie oben; Tag 24: Saison-/Geschenk-Pin | Tag 24: Karussell „Geschenkideen“; Tag 26: Reel | Tag 23 + 26: A |
| 29–30 | Bestseller der Auswertung erneut als **neuer** Pin (neues Bild) | Best-of-Karussell | Umfrage |

Jeden Montag füllt Claude die Queue für die kommende Woche mit **Entwürfen**. Du gibst sie frei (ca. 20 Minuten).

---

## 5. Prompt-Bibliothek

Platzhalter in `{geschweiften Klammern}`. Die Prompts funktionieren in Claude, ChatGPT und im Buffer AI Assistant.

### P0: Sitzungsregeln (immer zuerst)
```
Du bist mein Social-Media-Assistent für Amazon-Affiliate-Inhalte (Markt DE).
Feste Regeln:
1. Lege in Buffer AUSSCHLIESSLICH Entwürfe/Ideen an. Niemals direkt planen oder veröffentlichen.
2. Keine Preise, keine Rabatt-Prozente, keine Lieferzeiten nennen. Stattdessen: "Aktuellen Preis auf Amazon prüfen".
3. Keine erfundenen Bewertungen, Sterne, Testergebnisse oder Erfahrungen. Nur Eigenschaften aus {Produktinfo}
   und meine eigenen Notizen {meine_Erfahrung} verwenden. Fehlt eine Info, schreibe sie nicht.
4. Jeder Post mit Link enthält: "#Anzeige" am Anfang UND den Satz
   "Als Amazon-Partner verdiene ich an qualifizierten Verkäufen."
5. Nur Links aus meiner Liste verwenden, mit der passenden Tracking-ID der Plattform. Links nie verändern.
6. Keine Superlative ohne Beleg ("das beste", "Testsieger"), keine Heilversprechen.
7. Deutsch, Du-Form, freundlich, konkret.
```

### P1: Pinterest-Pin
```
Erstelle 3 Varianten für einen Pinterest-Pin.
Produkt: {Produktname}
Fakten: {Stichpunkte aus der Amazon-Produktseite}
Zielgruppe/Problem: {Problem}
Link: {amazon_link_mit_-pin-21}
Liefere je Variante:
- Pin-Titel (max. 100 Zeichen, Suchbegriff vorne)
- Beschreibung (2–3 Sätze, natürliche Suchbegriffe, endet mit "#Anzeige · Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.")
- 3–5 Hashtags
- Bild-Text-Overlay (max. 6 Wörter)
- Board-Vorschlag aus: {Boardliste}
```
(Die Zeichengrenzen sind meine Arbeitsannahme. Buffer zeigt die echten Grenzen beim Erstellen an.)

### P2: Instagram-Karussell
```
Erstelle ein Instagram-Karussell (6 Folien) zum Thema {Thema} mit den Produkten {Liste}.
Folie 1: Hook (max. 8 Wörter, Problem oder Neugier)
Folien 2–5: je 1 Produkt/Tipp: Überschrift (max. 5 Wörter) + 1 Satz Nutzen (nur belegte Eigenschaften)
Folie 6: "Alle Produkte: Link in Bio" + "Anzeige"
Caption: Zeile 1 "#Anzeige", Hook-Satz, 3 Sätze Mehrwert, CTA "Link in Bio unter '{Thema}'",
Partner-Hinweis, 8–15 Hashtags (Mischung aus groß/mittel/nischig, deutsch).
Erinnere mich am Ende: Label "Bezahlte Partnerschaft" in Instagram setzen.
```

### P3: Reel-/TikTok-Skript
```
Schreibe ein 20-Sekunden-Reel-Skript zu {Produkt}, das ich selbst filmen kann.
Format: Tabelle Sekunde | Bild (was ich filme) | Text-Overlay | gesprochener Satz.
0–2 s: Hook mit Alltagsproblem. 3–15 s: Lösung zeigen (3 Schnitte). 16–20 s: CTA "Link in Bio" + "Werbung".
Dazu: Caption (mit #Anzeige + Partner-Hinweis) und 5 Hashtags.
Hinweis an mich: Bei TikTok den Schalter "Kommerzielle Inhalte offenlegen" aktivieren.
```

### P4: Facebook / Threads-Kurztext
```
Schreibe 3 kurze Posts (max. 4 Sätze) zu {Produkt} für {Facebook|Threads}.
Struktur: "#Anzeige" · Problem-Frage · Nutzen in 1 Satz · Link {link_-fb-21} · Partner-Hinweis.
Eine Variante als Frage an die Community formulieren.
```

### P5: Mehrwert-Post (ohne Link)
```
Schreibe einen Mehrwert-Post zu {Thema} für {Plattform} ohne Produktlink:
3–5 konkrete Tipps, die man sofort umsetzen kann, 1 Frage an die Community am Ende, 5 Hashtags.
```

### P6: Bild-Prompt (Gemini / Canva Magic Media)
```
Fotorealistisches {Hochformat 2:3 | Quadrat 1:1 | 4:5} Lifestyle-Bild: {Szene, z. B. aufgeräumte Werkbank in einer hellen Garage},
natürliches Tageslicht, Farbpalette {Markenfarben}, viel freie Fläche oben für Text,
KEINE Markenlogos, KEIN Text im Bild, KEIN bestimmtes Markenprodukt, keine Personen mit erkennbarem Gesicht.
```
**Wichtig:** KI-Bilder **nur als Stimmungs- oder Hintergrundbild** verwenden. Niemals so tun, als zeige das Bild das echte Produkt, das wäre irreführend.

### P7: Wöchentliche Auswertung
```
Hier sind meine Zahlen der letzten Woche:
- Buffer-Analytics (CSV/Text): {daten}
- PartnerNet-Bericht pro Tracking-ID (Klicks, bestellte Artikel, Umsatz, Provision): {daten}
Analysiere: Top-3 und Flop-3 Posts, Klickrate je Plattform, Conversion je Tracking-ID,
welches Format/Thema/Uhrzeit besser lief. Leite max. 5 konkrete Änderungen für nächste Woche ab
und begründe jede mit einer Zahl. Erfinde keine Daten; wenn Daten fehlen, sag es.
```

---

## 6. Bild-Workflow

### 6.1 Rechtlich saubere Bildquellen (Rangfolge)
1. **Eigene Fotos** von Produkten, die du besitzt. Das ist am glaubwürdigsten und rechtlich am saubersten.
2. **Canva-Vorlagen und Canva-Elemente** im Rahmen der Canva-Lizenz. Laut Sekundärquelle ist kommerzielle Nutzung auch im Free-Plan erlaubt, ⚠ Lizenzbedingungen prüfen. Die KI-Nutzung ist im Free-Plan monatlich begrenzt (Angaben schwanken, laut einer Quelle bis zu 200 Standard-Nutzungen pro Monat). Quellen: https://www.krea.ai/blog/is-canva-free-what-the-free-plan-and-canva-ai-include-in-2026, https://www.eesel.ai/es/blog/precios-canva-ai, https://canva.com/help/ai-access
3. **KI-Hintergründe** (Gemini, Gratis-Stufe ca. 20 Bilder pro Tag, Limits ändern sich). Quelle: https://support.google.com/gemini/answer/16275805
4. **Amazon-Produktbilder** erst, wenn du API-Zugang hast, und dann nur so, wie es die API-Lizenz erlaubt.
5. ❌ **Nicht erlaubt:** Screenshots von Amazon, Herstellerbilder aus der Google-Bildersuche, Fotos anderer Creator.

### 6.2 Branding (einmal festlegen, dann Vorlage)
- **2 Hauptfarben + 1 Akzentfarbe.** Vorschlag für Handwerk: Anthrazit `#2B2D31`, Warmweiß `#F5F1EA`, Signal-Orange `#F28C28`.
- **2 Schriften:** eine fette Headline-Schrift und eine gut lesbare Fließtext-Schrift (aus Canva Free).
- **Fester Platz** für Logo bzw. Kontonamen und für das Wort „Anzeige“, wenn ein Link im Post ist.
- In Canva **1 Brand Kit** anlegen, im Free-Plan ist eins enthalten. Quelle: https://www.krea.ai/blog/is-canva-free-what-the-free-plan-and-canva-ai-include-in-2026

### 6.3 Formate (Canva-Vorlagen anlegen)

| Vorlage | Format | Nutzung |
|---|---|---|
| Pin | 1000×1500 px (2:3) | Pinterest |
| Feed/Karussell | 1080×1350 px (4:5) | Instagram, Facebook |
| Quadrat | 1080×1080 px | Facebook, Threads |
| Story/Reel-Cover | 1080×1920 px (9:16) | Stories, Reels, TikTok, Shorts |

(Die Pixelmaße sind die üblichen Canva-Vorlagen. Ich habe sie nicht gesondert recherchiert. Buffer warnt beim Upload, wenn ein Format nicht passt.)

### 6.4 Ablauf pro Woche (ca. 45 Minuten)
1. Claude liefert pro Post eine Overlay-Headline und eine Bildidee (Prompt P6).
2. Du öffnest in Buffer → Post-Entwurf → **Canva** und wählst die passende Vorlage.
3. Bild tauschen (eigenes Foto oder KI-Hintergrund), Headline einfügen, „Anzeige“-Platz füllen.
4. Speichern. Das Bild landet direkt im Buffer-Entwurf.

---

## 7. Automatisierungs-Workflow

### 7.1 Wochenzyklus

| Wann | Wer | Was |
|---|---|---|
| So, 15 min | **Du** | 5–10 Produkte auswählen und SiteStripe-Links (je Plattform-ID) in `products.csv` eintragen, plus eigene Notizen |
| Mo | **Claude** (Sitzung, die du startest) | Mit P0 + P1–P5 Texte erzeugen → Compliance-Check (7.3) → per MCP **Entwürfe** in Buffer anlegen |
| Mo/Di, 30 min | **Du** | Bilder per Canva anhängen, Entwürfe lesen, **freigeben**, in die Queue verschieben |
| täglich | Buffer | veröffentlicht |
| tägl. 5 min | **Du** | Kommentare beantworten (nicht automatisieren!), Stories manuell |
| Fr | **Claude** | Auswertung mit P7, Vorschläge für die nächste Woche |

### 7.2 Vorlage `products.csv`
```csv
id;nische;produktname;fakten;meine_erfahrung;link_pin;link_ig;link_fb;board;status
1;heimwerken;Beispiel-Akkuschrauber;"18V; 2 Akkus; Koffer";"nutze ich seit 1 Jahr fürs Möbel-Aufbauen";https://amzn.to/xxxxx;https://amzn.to/yyyyy;https://amzn.to/zzzzz;Werkzeug-Grundausstattung;neu
```
- `fakten` kopierst du **von der Amazon-Produktseite** (nur Eigenschaften, keine Preise).
- `meine_erfahrung` darf leer bleiben. Dann schreibt Claude **keine** Erfahrungsaussage.
- Kostenlose Alternative: dieselbe Tabelle als **Google Sheet**. Mit Make (1.000 Ops pro Monat) kann sie später Entwürfe automatisch anlegen.

### 7.3 Compliance-Check-Skript (kostenlos, läuft lokal)
Dieses Skript prüft die Entwürfe, **bevor** sie in Buffer landen. Ich kann es dir als Datei `check_posts.py` anlegen.

```python
#!/usr/bin/env python3
"""Prüft Post-Entwürfe (CSV: plattform;text;link) auf Pflichtangaben und Regelverstöße."""
import csv, re, sys

PFLICHT_HINWEIS = "Als Amazon-Partner verdiene ich an qualifizierten Verkäufen"
TRACKING = {"pinterest": "-pin-21", "instagram": "-ig-21", "facebook": "-fb-21", "threads": "-fb-21"}
# Arbeitsannahmen – bei Bedarf anpassen (Buffer zeigt die echten Limits an):
MAX_LEN = {"pinterest": 500, "instagram": 2200, "facebook": 2000, "threads": 500, "x": 280}

VERBOTEN = [
    (r"\d+(?:[.,]\d+)?\s?(?:€|eur\b|euro\b)", "Preisangabe – nur über API erlaubt"),
    (r"\b\d{1,2}\s?%\s?(rabatt|günstiger|reduziert)", "Rabattangabe"),
    (r"\b(testsieger|bestes?\b|nr\.?\s?1|garantiert)", "unbelegter Superlativ"),
    (r"\b[1-5][.,]?\d?\s?(sterne|stars)\b", "Bewertungsangabe"),
    (r"(bit\.ly|tinyurl|t\.co/|cutt\.ly)", "Fremd-Kürzer – nur amzn.to oder voller Amazon-Link"),
]

def pruefe(plattform, text, link):
    fehler, p, t = [], plattform.lower().strip(), text.lower()
    hat_link = bool(link.strip()) or "amzn.to" in t or "amazon.de" in t
    if hat_link:
        if "#anzeige" not in t and "werbung" not in t:
            fehler.append("Kennzeichnung '#Anzeige'/'Werbung' fehlt")
        if PFLICHT_HINWEIS.lower() not in t:
            fehler.append("Amazon-Partner-Hinweis fehlt")
        if link and "amzn.to" not in link and p in TRACKING and TRACKING[p] not in link:
            fehler.append(f"Link ohne Tracking-ID {TRACKING[p]}")
        if p == "instagram" and ("amzn.to" in t or "amazon.de/" in t):
            fehler.append("Link im Instagram-Text ist nicht klickbar → 'Link in Bio' nutzen")
    for muster, grund in VERBOTEN:
        if re.search(muster, t):
            fehler.append(grund)
    if p in MAX_LEN and len(text) > MAX_LEN[p]:
        fehler.append(f"zu lang ({len(text)} > {MAX_LEN[p]})")
    return fehler

if __name__ == "__main__":
    ok = True
    with open(sys.argv[1], encoding="utf-8") as f:
        for i, row in enumerate(csv.DictReader(f, delimiter=";"), start=2):
            for fe in pruefe(row["plattform"], row["text"], row.get("link", "")):
                ok = False
                print(f"Zeile {i} [{row['plattform']}]: {fe}")
    print("✅ Alle Entwürfe ok" if ok else "❌ Bitte korrigieren")
    sys.exit(0 if ok else 1)
```
Aufruf: `python3 check_posts.py entwuerfe.csv`
Hinweis: Mit `amzn.to`-Kurzlinks kann das Skript die Tracking-ID nicht sehen. Deshalb verwaltest du die Links pro Plattform in getrennten Spalten von `products.csv`.

### 7.4 Optional: Make-Szenario (wenn kein MCP möglich ist)
1. **Trigger:** Google Sheets → „Watch Rows“ (Status = „freigegeben“).
2. **Aktion:** Buffer → Post als Entwurf anlegen (Make bietet eine Buffer-Integration, ⚠ prüfe, ob sie schon die neue API nutzt).
3. **Aktion:** Sheet-Status auf „in Buffer“ setzen.

Bei 3 Aktionen × ca. 30 Posts pro Monat ≈ 90 Operationen. Das liegt weit unter der Gratis-Grenze.

---

## 8. Compliance-Checkliste

### Amazon
- [ ] Alle Profile, die Start Page und die Website mit vollständiger URL im PartnerNet eingetragen
- [ ] Partner-Hinweis „Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.“ in **jeder Bio** bzw. Profilbeschreibung, auf der Start Page **und** in jedem Post mit Link. (Der exakte Pflichtwortlaut ist ⚠ im PartnerNet zu prüfen, Quellen nennen Varianten: https://www.iubenda.com/de/help/27247-amazon-partnerprogramm-ergaenzungen-zur-datenschutzerklaerung/, https://termly.io/de/ressourcen/artikel/amazon-affiliate-offenlegung/)
- [ ] Hinweis **direkt beim Link**, nicht unter „mehr“ versteckt. Quelle: https://usercentrics.com/guides/terms-of-service/amazon-affiliate-disclosure/
- [ ] Nur SiteStripe- bzw. amzn.to-Links mit Tracking-ID, keine verschleiernden Kürzer
- [ ] Keine Preise, Rabatte oder Sterne-Bewertungen ohne API
- [ ] Keine Amazon-Bilder ohne API-Lizenz, keine Screenshots
- [ ] Keine Links in DMs, E-Mails, WhatsApp, PDFs oder E-Books
- [ ] Keine eigenen Käufe über eigene Links, keine Aufforderung an Freunde, über deinen Link zu kaufen
- [ ] „Amazon“ nicht im Kontonamen oder Logo verwenden (Markenrecht, ⚠ Richtlinie zur Marken-Nutzung im PartnerNet lesen)

### Deutsches Recht
- [ ] **Werbekennzeichnung:** Posts mit Affiliate-Link sind kommerzielle Kommunikation und brauchen eine klare Kennzeichnung („Anzeige“ oder „Werbung“) **am Anfang** (§ 5a Abs. 4 UWG). Quellen: https://www.ihk.de/chemnitz/recht-und-steuern/rechtsinformationen/internetrecht/kennzeichnung-von-werbung-durch-influencer-5270264, https://datenschutz-generator.de/influencer-werbung
- [ ] Auch Bilder bzw. Videos mit Link: „Anzeige“ im Bild-Overlay bzw. gesprochen im Video
- [ ] **Impressum** (§ 5 DDG) aus jedem Profil mit höchstens 2 Klicks erreichbar. Quelle: https://www.e-recht24.de/impressum/13078-impressum-auf-instagram.html
- [ ] **Datenschutzerklärung** auf der Start Page, inklusive Amazon-Partnerprogramm
- [ ] Keine irreführenden Aussagen: keine erfundenen Erfahrungen oder Tests, KI-Bilder nicht als Produktfoto ausgeben
- [ ] Steuern und Gewerbe ⚠ mit Finanzamt oder Steuerberatung klären

### Plattformen
- [ ] Instagram/Facebook: Label „Bezahlte Partnerschaft“ setzen (Creator- oder Business-Konto). Quelle: https://help.instagram.com/android-app/1109894795810258
- [ ] Pinterest: Offenlegung im Pin, Link passt zum Pin-Inhalt. Quelle: https://create.pinterest.com/en-ca/blog/affiliate-marketing-link-basics/
- [ ] TikTok: Schalter „Kommerzielle Inhalte offenlegen“ setzen, **keine** automatisierten Massen-Werbeposts. Quellen: https://ads.tiktok.com/help/article/how-to-turn-on-the-commercial-content-disclosure-setting-in-tiktok, https://www.tiktok.com/community-guidelines/en/integrity-authenticity/
- [ ] Kein identischer Text auf allen Plattformen gleichzeitig: Jede Plattform bekommt eine eigene Variante
- [ ] Kommentare von Hand beantworten. Keine Bots für Likes, Follows oder Kommentare

---

## 9. Erfolgsmessung

### 9.1 KPIs

| KPI | Quelle | Ziel nach 30 Tagen (Orientierung, kein Versprechen) |
|---|---|---|
| Ausspielungen / Reichweite je Kanal | Buffer Analytics (30 Tage im Free-Plan) | Trend steigend |
| Link-Klicks je Tracking-ID | PartnerNet-Bericht | > 0 auf jeder Plattform |
| Bestellte Artikel / Conversion (Bestellungen ÷ Klicks) | PartnerNet | erste qualifizierte Verkäufe |
| **Qualifizierte Verkäufe bis Tag 180** | PartnerNet | **≥ 3 (Pflicht!)** |
| Gespeicherte Pins / Saves | Pinterest-Analytics | Trend steigend |
| Follower-Zuwachs | Buffer / Apps | Trend steigend |
| Anteil Mehrwert- vs. Affiliate-Posts | Kalender | ≥ 2:1 |

### 9.2 Wöchentliche Auswertung (Freitag, 15 Minuten)
1. Im PartnerNet den Bericht „Nach Tracking-ID“ für die letzten 7 Tage öffnen und als Tabelle kopieren oder exportieren.
2. In Buffer Analytics die Post-Liste der letzten 7 Tage kopieren. Wenn der MCP verbunden ist, ruft Claude sie selbst ab.
3. Prompt P7 ausführen.
4. Claude schreibt die Ergebnisse in `LOG.md` mit Datum, Erkenntnis und Maßnahme. So entsteht ein Lernprotokoll.
5. **Regel für Änderungen:** pro Woche nur 1–2 Dinge ändern (z. B. Uhrzeit **oder** Format). Sonst weiß man nicht, was gewirkt hat.

### 9.3 Monatlicher Check
- Nische behalten oder wechseln?
- Kanal behalten oder tauschen?
- Upgrade-Kriterien aus 1.3 erfüllt?

---

## 10. Risiken und Kosten

| Risiko | Wahrscheinlichkeit | Auswirkung | Gegenmaßnahme | Kosten |
|---|---|---|---|---|
| Amazon-Konto wird nach 180 Tagen geschlossen (weniger als 3 Verkäufe) | mittel | hoch | Früh starten, Pinterest priorisieren (klickbare Links), Nische mit echtem Problem-Lösungs-Bezug | 0 € |
| Amazon-Sperre wegen Regelverstoß (Preise, Bilder, DMs, fehlender Hinweis) | gering bei Einhaltung | sehr hoch (Provisionen futsch) | Checkliste 8 + `check_posts.py` | 0 € |
| Spam-Einstufung durch Plattform (zu viele Links, Wiederholungen) | mittel | hoch | 80/20-Regel, eigene Texte pro Plattform, max. 1 Post pro Tag pro Kanal | 0 € |
| TikTok-Verstoß gegen das Verbot automatisierter Massen-Werbeposts | hoch, wenn automatisiert | Konto gesperrt | TikTok erst in Phase 2, nur manuelle, selbst gefilmte Videos | 0 € |
| Abmahnung (fehlende Werbekennzeichnung oder fehlendes Impressum) | mittel | hoch (Anwaltskosten im drei- bis vierstelligen Bereich möglich, ⚠ grobe Schätzung) | Checkliste 8, Impressum vor dem ersten Post | 0 € (Generatoren) bzw. optional Rechtsberatung |
| Urheberrechtsverletzung bei Bildern | gering bei eigenen Fotos | hoch | Abschnitt 6.1 | 0 € |
| Buffer-Limit (10 Posts pro Kanal) | sicher | gering | wöchentlich nachfüllen | 0 € |
| Mehr als 3 Kanäle gewünscht | sicher | mittel | Upgrade Essentials | ab ca. 6 $ pro Kanal und Monat (⚠ Euro-Preis prüfen) |
| Erster Kommentar mit Link gewünscht | — | gering | Link in Bio / Start Page | 0 € (sonst Essentials) |
| Kein Amazon-API-Zugang (keine Preise und Bilder automatisch) | hoch am Anfang | mittel | manuelle Produktauswahl, eigene Bilder | 0 € |
| Buffer-MCP nicht nutzbar (Claude-Tarif, Störung) | gering bis mittel | gering | Variante D: Copy-Paste | 0 € |
| Regeländerungen (Amazon, Plattformen, Buffer) | mittel | mittel | Quartalsweise Regel-Check durch Claude | 0 € |
| Gratis-KI-Limits sinken (Canva, Gemini) | mittel | gering | Vorlagen + eigene Fotos statt KI | 0 € |
| Optional: n8n-Server | — | — | nur wenn Make nicht reicht | ca. 3–7 € pro Monat |

**Gesamtkosten im Startmodell: 0 € pro Monat.** Optionale Kosten: Buffer Essentials ab ca. 6 $ pro Kanal und Monat, n8n-Server ca. 3–7 € pro Monat, Rechtsberatung nach Bedarf.

---

## 11. Zeitplan (Woche 1–4)

### Woche 1: Fundament (keine Posts mit Links!)

| Du | Ich (Claude) |
|---|---|
| Entscheidung: 1–2 Nischen, 3 Kanäle | Prüfliste für die Regel-Verifikation vorbereiten |
| **Regel-Check selbst lesen:** PartnerNet-Teilnahmebedingungen, Richtlinien, Gebührentabelle, Buffer-Preisseite | Impressum- und Datenschutz-Textbausteine **als Entwurf** (Generator-Empfehlung) |
| PartnerNet-Konto anlegen, Tracking-IDs erstellen | `products.csv` und `check_posts.py` als Dateien anlegen |
| Buffer-Konto, 3 Kanäle verbinden, Instagram auf Creator-Konto umstellen | Bio-Texte (mit Partner-Hinweis) für alle 3 Profile entwerfen |
| Canva-Konto + Brand Kit | Canva-Vorlagen-Briefing (Farben, Schriften, 4 Formate) |
| Buffer-MCP mit Claude verbinden (3.4) | Verbindung testen: nur Kanäle **lesen** |

### Woche 2: Erster Content
| Du | Ich |
|---|---|
| 10 Produkte + Links + eigene Notizen in `products.csv` | 7 Tage Content (Kalender Tag 1–7) als **Entwürfe** in Buffer |
| 5–10 eigene Produktfotos machen | Bild-Briefings + KI-Hintergrund-Prompts |
| Entwürfe prüfen und **freigeben** | Compliance-Check aller Entwürfe |
| Start Page mit Produkten, Hinweis, Impressum veröffentlichen | Texte für die Start Page |

### Woche 3: Rhythmus
| Du | Ich |
|---|---|
| Wöchentlich freigeben (30 min), Kommentare beantworten | Tage 8–21 als Entwürfe, erstes Reel-Skript |
| 1 Reel filmen | Erste Auswertung (P7), `LOG.md` starten |

### Woche 4: Auswerten und Verbessern
| Du | Ich |
|---|---|
| PartnerNet- und Buffer-Zahlen bereitstellen | 30-Tage-Auswertung, Anpassung von Zeiten, Formaten und Themen |
| Entscheidung: Nische, Kanäle, Upgrade (Kriterien 1.3) | Kalender für Monat 2, Vorschlag Phase 2 (Video, TikTok/Shorts) |

---

## 12. Quellenverzeichnis

**Buffer**
- https://support.buffer.com/article/595-features-available-on-each-buffer-plan
- https://support.buffer.com/hc/en-us/articles/1500005350522
- https://support.buffer.com/articles/supported-channels-LM3P7Y4zsp
- https://support.buffer.com/articles/connecting-your-channels-to-buffer-HvWLgAJvL9
- https://buffer.com/pricing · https://buffer.com/pricing.md
- https://buffer.com/resources/buffer-api-is-here/
- https://buffer.com/resources/best-social-media-apis/
- https://developers.buffer.com/guides/integrations/mcp.html
- https://developers.buffer.com/guides/integrations/claude.md
- https://developers.buffer.com/index.md · https://developers.buffer.com/roadmap
- https://buffer.com/de/integrations/claude
- https://buffer.com/resources/how-to-post-on-social-media-from-claude/
- https://napoleoncat.com/blog/buffer-pricing/ (Sekundär)
- https://use-apify.com/blog/buffer-review (Sekundär)

**Amazon**
- https://affiliate-program.amazon.com/help/operating/agreement
- https://affiliate-program.amazon.com/help/operating/policies
- https://affiliate-program.amazon.com/gp/associates/help/operating/linking/
- https://affiliate-program.amazon.com/gp/associates/help/t5/a16
- https://associates.amazon.ca/help/node/topic/GQ5CMSPVXBXSFDFV
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/migrating-to-creatorsapi-from-paapi
- https://partnernet.amazon.de/gp/associates/promo/advertisingfeeschedule
- https://wordpress.org/support/topic/support-for-amazon-creators-api/ (Forum, unbestätigt)
- https://neilpatel.com/de/blog/amazon-partnernet-affiliate-umsaetze/ (Sekundär)
- https://wiseppc.com/de/blog/amazon-affiliate-program/ (Sekundär)
- https://omr.com/de/reviews/contenthub/amazon-partnerprogramm (Sekundär)
- https://app.urlgeni.us/blog/amazon-affiliate-polices-2024 (Sekundär)
- https://conductatlas.com/platform/amazon-associates/amazon-associates-program-policies/provision/CA-P-064526/link-shortening-must-make-amazon-destination-clear/ (Sekundär)
- https://usercentrics.com/guides/terms-of-service/amazon-affiliate-disclosure/ (Sekundär)
- https://www.iubenda.com/de/help/27247-amazon-partnerprogramm-ergaenzungen-zur-datenschutzerklaerung/
- https://termly.io/de/ressourcen/artikel/amazon-affiliate-offenlegung/ (Sekundär)

**Plattformen**
- https://create.pinterest.com/en-ca/blog/affiliate-marketing-link-basics/
- https://www.shopify.com/blog/pinterest-affiliate-marketing (Sekundär)
- https://help.instagram.com/android-app/1109894795810258
- https://www.lilachbullock.com/instagram-affiliate-program/ (Sekundär)
- https://www.kontentino.com/de/fragen-und-antworten/anklickbare-links-instagram-captions/ (Sekundär)
- https://smashballoon.com/de/how-to-add-a-link-in-tiktok-bio/ (Sekundär)
- https://www.tiktok.com/community-guidelines/en/integrity-authenticity/
- https://ads.tiktok.com/help/article/how-to-turn-on-the-commercial-content-disclosure-setting-in-tiktok

**Recht (DE)**
- https://www.ihk.de/chemnitz/recht-und-steuern/rechtsinformationen/internetrecht/kennzeichnung-von-werbung-durch-influencer-5270264
- https://datenschutz-generator.de/influencer-werbung
- https://www.e-recht24.de/impressum/13078-impressum-auf-instagram.html
- https://www.haendlerbund.de/de/leistungen/rechtssicherheit/agb-service/impressum/impressum-influencer

**Tools und Bilder**
- https://zapier.com/blog/zapier-pricing/
- https://dev.to/devtoolpicks/zapier-vs-make-vs-n8n-in-2026-the-honest-comparison-for-solo-developers-1b46 (Sekundär)
- https://www.krea.ai/blog/is-canva-free-what-the-free-plan-and-canva-ai-include-in-2026 (Sekundär)
- https://www.eesel.ai/es/blog/precios-canva-ai (Sekundär)
- https://canva.com/help/ai-access
- https://support.google.com/gemini/answer/16275805

---

## 13. Was ich von dir brauche

1. **Nische(n):** Welche 1–2 aus Abschnitt 4.1, oder eine eigene? Welche Produkte besitzt du selbst und kannst sie fotografieren?
2. **Budget:** Bleibt es strikt bei 0 €, oder ist ab einem Schwellenwert ein Upgrade okay (z. B. Buffer Essentials für 1–3 Kanäle)?
3. **Vorhandene Accounts:** Hast du schon PartnerNet, Buffer, Instagram, Pinterest, Facebook-Seite, TikTok, Canva? Falls ja: mit wie vielen Followern, und ist Instagram ein Creator- oder Business-Konto?
4. **Claude-Zugang:** Nutzt du Claude.ai (welcher Tarif?), Claude Code oder ChatGPT? Davon hängt ab, ob wir den Buffer-MCP direkt verbinden oder Copy-Paste nutzen.
5. **Impressum:** Hast du eine Adresse, die du im Impressum angeben kannst (oder einen Impressums-Service)? Hast du schon ein Gewerbe angemeldet?
6. **Zeit:** Wie viele Minuten pro Woche kannst du für Freigaben, Fotos und Kommentare einplanen? (Empfohlen: 60–90 min)
7. **Freigabe:** Darf ich nach Woche 1 **Entwürfe** (nicht geplante Posts) per MCP in deinem Buffer anlegen?
