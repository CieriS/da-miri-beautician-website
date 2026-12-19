import { expect, test } from "@playwright/test";
import disponibilita from "../data/disponibilita.json";
import { EXPIRED_URL } from "../playwright.config";

const textOf = (href: string | null) => (href ? new URL(href).searchParams.get("text") : null);

test.describe("Scegli in 3 tocchi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("percorso per lui: ceretta → per lui → WhatsApp con pacchetto e prezzo", async ({ page }) => {
    const section = page.locator("#scegli");
    await section.scrollIntoViewIfNeeded();
    const wax = section.getByRole("button", { name: /^Ceretta/ });
    await wax.click();
    await expect(wax).toHaveAttribute("aria-pressed", "true");

    const forHim = section.getByRole("button", { name: "Per lui" });
    await forHim.click();
    await expect(forHim).toHaveAttribute("aria-pressed", "true");

    const result = section.locator("[data-chooser-result]");
    await expect(result).toContainText("Uomo: schiena + spalle");
    await expect(result).toContainText("28");
    const link = result.locator('[data-service="ceretta"] a[href^="https://wa.me/"]');
    await expect(link).toHaveCount(1);
    expect(textOf(await link.getAttribute("href"))).toContain("Ceretta — Uomo: schiena + spalle");
    await expect(link).toHaveAttribute("target", "_blank");
  });

  test("da tastiera: massaggio diretto, risultato annunciato, Ricomincia", async ({ page }) => {
    const section = page.locator("#scegli");
    const relax = section.getByRole("button", { name: /^Rilassarmi/ });
    await relax.focus();
    await page.keyboard.press("Enter");

    const live = section.locator('[aria-live="polite"]');
    await expect(live).toContainText("Massaggio rilassante");
    await expect(live).toContainText("45");
    const link = live.locator('[data-service="massaggio-rilassante"] a');
    expect(textOf(await link.getAttribute("href"))).toContain("Massaggio rilassante");

    // Cambiare risposta aggiorna il risultato.
    await section.getByRole("button", { name: /^Gambe leggere/ }).click();
    await expect(live).toContainText("Massaggio drenante gambe");

    const restart = section.getByRole("button", { name: "Ricomincia" });
    await restart.focus();
    await page.keyboard.press("Enter");
    await expect(live).toBeEmpty();
    await expect(section.getByRole("button", { name: /^Rilassarmi/ })).toBeFocused();
    await expect(restart).toHaveCount(0);
  });

  test("i pulsanti sono alti almeno 44px e la pagina resta scorrevole", async ({ page }) => {
    const buttons = page.locator("#scegli button");
    for (const box of await buttons.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(44);
    }
    await page.locator("#scegli").getByRole("button", { name: /^Ceretta/ }).click();
    const overflow = await page.evaluate(() => getComputedStyle(document.body).overflow + getComputedStyle(document.documentElement).overflow);
    expect(overflow).not.toContain("hidden");
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
});

test.describe("Disponibilità della settimana", () => {
  test("con i dati di oggi la riga è quella di data/disponibilita.json", async ({ page }) => {
    await page.goto("/");
    const note = page.locator("[data-availability]");
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
    const visible = disponibilita.attiva && today <= disponibilita.scadenza;
    if (visible) {
      await expect(note).toHaveText(disponibilita.testo);
      // Accanto alle CTA della hero, prima della foto.
      await expect(page.locator("#top [data-availability]")).toHaveCount(1);
    }
    else await expect(note).toHaveCount(0);
  });

  test("scaduta: la riga non compare", async ({ page }) => {
    await page.goto(EXPIRED_URL);
    await expect(page.locator("#scegli")).toBeVisible();
    await expect(page.locator("[data-availability]")).toHaveCount(0);
    await expect(page.getByText(disponibilita.testo)).toHaveCount(0);
  });
});
