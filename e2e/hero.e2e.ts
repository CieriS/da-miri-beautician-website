import { expect, test } from "@playwright/test";

/**
 * Prima schermata da telefono (375×812): foto, titolo, prezzi di partenza e bottone
 * WhatsApp devono essere visibili senza scorrere.
 */
test.use({ viewport: { width: 375, height: 812 } });

const inFirstScreen = async (locator: import("@playwright/test").Locator) => {
  const box = await locator.boundingBox();
  expect(box, "elemento non renderizzato").not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(812);
};

test("la prima schermata mostra foto, titolo, prezzi e prenotazione", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hero = page.locator("#top");

  const photo = hero.locator("img").first();
  await expect(photo).toBeVisible();
  const photoBox = await photo.boundingBox();
  expect(photoBox!.y).toBeLessThan(100);

  await inFirstScreen(hero.locator("h1"));

  const hooks = hero.locator('a[href="#massaggi"], a[href="#cerette"]');
  await expect(hooks).toHaveCount(2);
  for (const hook of await hooks.all()) {
    await inFirstScreen(hook);
    await expect(hook).toContainText("€");
  }

  const booking = hero.locator('[data-service="generale"] a[href*="wa.me"]');
  await expect(booking).toBeVisible();
  await inFirstScreen(booking);
  expect((await booking.boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test("su mobile niente ritratto né secondo bottone a occupare la prima schermata", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#top figure")).toBeHidden();
  await expect(page.locator('#top a[href="#come-funziona"]')).toBeHidden();
});

test("i prezzi della hero portano al listino", async ({ page }) => {
  await page.goto("/");
  await page.locator('#top a[href="#cerette"]').click();
  await expect(page.locator("#cerette")).toBeInViewport();
});
