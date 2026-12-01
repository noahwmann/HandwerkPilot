import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

// Kernablauf (Definition of Done):
// Registrierung → Betrieb → Preise → Anfrage → Maße → Freigabe → PDF
// Läuft gegen lokales Supabase mit Mailpit und dem Fake-KI-Adapter (synthetische Daten).

const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";

async function confirmationLink(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const body = (await res.json()) as { messages?: Array<{ ID: string }> };
    if (body.messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${body.messages[0].ID}`)).json()) as { Text: string; HTML: string };
      const link = (msg.HTML.match(/href="([^"]*verify[^"]*)"/)?.[1] ?? msg.Text.match(/https?:\/\/\S*verify\S*/)?.[0])?.replace(/&amp;/g, "&");
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Keine Bestätigungs-E-Mail gefunden");
}

async function registerAndSetup(page: Page) {
  const email = `e2e-${randomUUID().slice(0, 8)}@example.test`;
  const password = `Pw-${randomUUID()}`;

  await page.goto("/register");
  await page.getByLabel("E-Mail").fill(email);
  await page.getByLabel("Passwort", { exact: true }).fill(password);
  await page.getByLabel("Passwort wiederholen").fill(password);
  await page.getByRole("button", { name: "Registrieren" }).click();
  await expect(page.getByText("Fast geschafft")).toBeVisible();

  await page.goto(await confirmationLink(email));
  await expect(page).toHaveURL(/\/app\/onboarding/);

  await page.getByLabel("Name des Betriebs *").fill("Malerbetrieb E2E (Demodaten)");
  await page.getByLabel("Alle Öffnungen abziehen").check();
  await page.getByRole("button", { name: "Betrieb anlegen" }).click();
  await expect(page).toHaveURL(/\/app\/services/);
  await expect(page.getByText("Malervorlage ist übernommen")).toBeVisible();
  return { email, password };
}

test("Kernablauf bis zum freigegebenen PDF", async ({ page }, testInfo) => {
  page.on("dialog", (d) => d.accept());
  await registerAndSetup(page);

  // Preise eintragen
  await page.getByRole("row", { name: /Wandflächen streichen/ }).getByRole("link", { name: "Bearbeiten" }).click();
  await page.getByLabel("Nettopreis je Einheit in €").fill("8,50");
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Gespeichert.")).toBeVisible();

  // Anfrage analysieren (Fake-Adapter)
  await page.goto("/app/requests/new");
  await page.getByLabel("Anfragetext").fill(
    "Hallo, bitte das Wohnzimmer streichen. Das Wohnzimmer ist 7 x 5 m, Raumhöhe 2,50 m. Wände weiß.\n\nViele Grüße,\nErika Beispiel",
  );
  await page.getByRole("button", { name: "Analysieren" }).click();
  await expect(page).toHaveURL(/\/app\/requests\//);
  await expect(page.getByTestId("original-text")).toContainText("Raumhöhe 2,50 m");
  await expect(page.getByTestId("questions")).toContainText("Zustand");
  await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-pruefung.png`, fullPage: true });

  // Prüfen und übernehmen
  const room = page.getByTestId("review-room").first();
  await room.getByRole("checkbox").first().check();
  await room.getByLabel(/Länge 7,00 m/).check();
  await room.getByLabel(/Breite 5,00 m/).check();
  await room.getByLabel(/Höhe 2,50 m/).check();
  const task = page.getByTestId("review-task").filter({ hasText: "Wände streichen" });
  await task.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Ausgewähltes als Entwurf übernehmen" }).click();
  await expect(page).toHaveURL(/\/app\/offers\/[0-9a-f-]+$/);

  // Menge berechnet, aber noch nicht bestätigt → Freigabe gesperrt
  await expect(page.getByTestId("qty").first()).toHaveText("60,00");
  await expect(page.getByTestId("open-points")).toContainText("Menge nicht bestätigt");
  await expect(page.getByRole("button", { name: "Freigeben" })).toBeDisabled();

  await page.getByRole("button", { name: "Menge bestätigen" }).click();
  await expect(page.getByTestId("gross")).toHaveText("606,90 €");
  await expect(page.getByTestId("net")).toHaveText("510,00 €");
  await page.screenshot({ path: `test-results/screens/${testInfo.project.name}-angebot.png`, fullPage: true });

  // Freigabe → Version mit PDF
  await page.getByRole("button", { name: "Freigeben" }).click();
  await expect(page.getByText("Freigegeben. Version und PDF sind gespeichert.")).toBeVisible();
  const pdfLink = page.getByRole("link", { name: "PDF herunterladen" });
  await expect(pdfLink).toBeVisible();
  const href = await pdfLink.getAttribute("href");
  const pdf = await page.request.get(href!);
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");

  // Gesperrt nach Freigabe
  await expect(page.getByRole("button", { name: "Als versendet markieren" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Raum hinzufügen" })).toHaveCount(0);
});

test("manuelles Angebot ohne KI mit sichtbar fehlenden Werten", async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await registerAndSetup(page);
  await page.goto("/app/offers/new");
  await page.getByRole("button", { name: "Leeres Angebot anlegen" }).click();
  await expect(page).toHaveURL(/\/app\/offers\/[0-9a-f-]+$/);

  await page.getByRole("button", { name: "Raum hinzufügen" }).click();
  await page.getByLabel("Länge (m)").fill("7");
  await page.getByLabel("Breite (m)").fill("5");
  // Höhe fehlt → Wandfläche nicht berechenbar
  await expect(page.getByTestId("room")).toContainText("Fehlt: Höhe");
  await page.getByLabel("Höhe (m)").fill("2,5");
  await expect(page.getByTestId("area-wall")).toContainText("60,00 m²");
  await expect(page.getByTestId("area-ceiling")).toContainText("35,00 m²");

  await page.getByLabel("Raum", { exact: true }).selectOption({ label: "Raum 1" });
  await page.getByLabel("Fläche").selectOption("ceiling");
  await page.getByRole("button", { name: "Hinzufügen", exact: true }).click();
  await page.getByRole("button", { name: "Speichern" }).click();
  await expect(page.getByText("Alles gespeichert")).toBeVisible();
  // Kein Kunde, kein Preis → offene Punkte sichtbar
  await expect(page.getByTestId("open-points")).toContainText("Kein Kunde zugeordnet");
  await expect(page.getByTestId("open-points")).toContainText("Preis fehlt");
  await expect(page.getByRole("button", { name: "Freigeben" })).toBeDisabled();
});
