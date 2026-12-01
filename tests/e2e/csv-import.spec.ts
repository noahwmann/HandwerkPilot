import { expect, test } from "@playwright/test";

// Abnahme M2: Beispiel-CSV wird korrekt importiert; fehlerhafte Zeilen werden benannt und nicht still verändert.
// Nutzt den Demo-Nutzer aus supabase/seed.sql.
test("CSV-Import mit Vorschau, Fehlern je Zeile und Dubletten", async ({ page }, testInfo) => {
  // Verändert den Demo-Katalog; einmal je Lauf genügt (frische DB: npm run db:reset).
  test.skip(testInfo.project.name !== "desktop", "nur einmal je Lauf");
  await page.goto("/login");
  await page.getByLabel("E-Mail").fill("demo@example.test");
  await page.getByLabel("Passwort").fill("demo-passwort-123");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page).toHaveURL(/\/app$/);

  await page.goto("/app/services/import");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("CSV-Datei").setInputFiles("tests/fixtures-leistungen.csv");
  await expect(page.getByText("4 gültig · 1 fehlerhaft · 3 mögliche Dublette(n)")).toBeVisible();
  const bad = page.getByRole("row", { name: /Fehlerhafte Zeile/ });
  await expect(bad).toContainText("Einheit „Eimer“ unbekannt");
  await expect(bad).toContainText("mehr als zwei Nachkommastellen");

  await page.getByRole("button", { name: /gültige Zeile\(n\) importieren/ }).click();
  await expect(page.getByText(/1 Leistung\(en\) importiert, 3 Dublette\(n\) übersprungen/)).toBeVisible();
  await expect(page.getByText("Zeile 5")).toBeVisible();

  await page.goto("/app/services");
  await expect(page.getByRole("row", { name: /Anfahrt/ })).toContainText("45,00 €");
  await expect(page.getByRole("row", { name: /Fehlerhafte Zeile/ })).toHaveCount(0);
});
