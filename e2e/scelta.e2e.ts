import { expect, test } from "@playwright/test";
import disponibilita from "../data/disponibilita.json";
import { EXPIRED_URL } from "../playwright.config";

const textOf = (href: string | null) => (href ? new URL(href).searchParams.get("text") : null);

test.describe("Scegli in 3 tocchi", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  for (const [label, table] of [["Per lui", "Uomo"], ["Per lei", "Donna"]] as const) {
    test(`#32 ceretta → ${label.toLowerCase()} porta alle voci del listino ${table.toLowerCase()}`, async ({ page }) => {
      const section = page.locator("#scegli");
      const wax = section.getByRole("button", { name: /^Ceretta/ });
      await wax.tap();
      await expect(wax).toHaveAttribute("aria-pressed", "true");
      await section.getByRole("link", { name: label }).tap();

      const list = page.locator("#cerette").getByRole("table", { name: table });
      await expect(list).toBeFocused();
      await expect(list.getByRole("button").first()).toBeInViewport({ ratio: 1 });
      // Il titolo del listino giusto è in cima, appena sotto l'header.
      const caption = (await list.locator("caption").boundingBox())!;
      expect(caption.y).toBeGreaterThanOrEqual(64);
      expect(caption.y).toBeLessThan(160);
      // Nessun pacchetto imposto: non è scelto nulla finché non si tocca una voce.
      await expect(page.locator('#cerette [aria-pressed="true"]')).toHaveCount(0);
      await expect(section.locator("[data-chooser-result]")).toHaveCount(0);
    });
  }

  test("#32 da tastiera il focus arriva al listino senza cornice, poi Tab va alla prima voce", async ({ page }) => {
    const section = page.locator("#scegli");
    await section.getByRole("button", { name: /^Ceretta/ }).press("Enter");
    await section.getByRole("link", { name: "Per lui" }).press("Enter");
    const list = page.locator("#cerette").getByRole("table", { name: "Uomo" });
    await expect(list).toBeFocused();
    // WebKit mostrerebbe la cornice anche dopo un tocco: `:focus-visible` passa dal link alla tabella.
    await expect(list).toHaveCSS("outline-style", "none");
    await page.keyboard.press("Tab");
    await expect(list.getByRole("button").first()).toBeFocused();
    await expect(list.getByRole("button").first()).toHaveCSS("outline-style", "solid");
  });

  test.describe("con animazioni", () => {
    test.use({ reducedMotion: "no-preference" });
    test("#32 lo scorrimento animato finisce sul listino giusto", async ({ page }) => {
      const section = page.locator("#scegli");
      await section.getByRole("button", { name: /^Ceretta/ }).tap();
      await section.getByRole("link", { name: "Per lui" }).tap();
      const caption = page.locator("#cerette").getByRole("table", { name: "Uomo" }).locator("caption");
      await expect.poll(async () => Math.round((await caption.boundingBox())!.y)).toBeLessThan(100);
      await expect.poll(async () => Math.round((await caption.boundingBox())!.y)).toBeGreaterThanOrEqual(64);
    });
  });

  for (const height of [560, 667, 812]) {
    test(`#32 dopo l'ultima risposta il risultato è tutto in vista, sopra la barra (375×${height})`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height });
      const section = page.locator("#scegli");
      const relax = section.getByRole("button", { name: /^Rilassarmi/ });
      // Il riquadro toccato è in fondo allo schermo: il risultato nasce fuori.
      await relax.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - window.innerHeight + 90, behavior: "instant" }));
      await relax.tap();
      const result = section.locator("[data-chooser-result]");
      await expect(result).toBeInViewport({ ratio: 1 });
      const bar = page.locator("[data-mobile-booking-bar]");
      await expect
        .poll(async () => {
          const box = (await result.boundingBox())!;
          return box.y + box.height <= height - (await bar.evaluate((el) => (el as HTMLElement).offsetHeight));
        })
        .toBe(true);
    });
  }

  test("#32 se il risultato è già in vista la pagina non si muove", async ({ page }) => {
    // Schermo alto: ci stanno domanda e risultato, anche quello con la descrizione più lunga.
    await page.setViewportSize({ width: 375, height: 1300 });
    const section = page.locator("#scegli");
    await section.getByRole("button", { name: /^Rilassarmi/ }).tap();
    await expect(section.locator("[data-chooser-result]")).toBeInViewport({ ratio: 1 });
    const before = await page.evaluate(() => window.scrollY);
    await section.getByRole("button", { name: /^Gambe leggere/ }).tap();
    await expect(section.locator("[data-chooser-result]")).toContainText("drenante");
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`#32 bordo dei riquadri almeno 3:1 sullo sfondo (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.reload();
      await page.locator("#scegli").getByRole("button", { name: /^Ceretta/ }).scrollIntoViewIfNeeded();
      const ratios = await page.locator('#scegli button[aria-pressed="false"]').evaluateAll((buttons) => {
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        // I colori CSS (anche oklab con trasparenza) si leggono dipingendoli sullo sfondo della pagina.
        const paint = (...colors: string[]) => {
          for (const color of colors) {
            context.fillStyle = color;
            context.fillRect(0, 0, 1, 1);
          }
          const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
            const value = channel / 255;
            return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const page = getComputedStyle(document.body).backgroundColor;
        return buttons.map((button) => {
          const [a, b] = [paint(page), paint(page, getComputedStyle(button).borderTopColor)].sort((x, y) => y - x);
          return (a! + 0.05) / (b! + 0.05);
        });
      });
      expect(ratios.length).toBe(4);
      for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3);
    });
  }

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
