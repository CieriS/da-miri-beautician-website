import { expect, test } from "@playwright/test";

const textOf = (href: string | null) => (href ? new URL(href).searchParams.get("text") : null);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("listino cerette visibile come tabella con prezzi", async ({ page }) => {
  const waxing = page.locator("#cerette");
  await waxing.scrollIntoViewIfNeeded();
  const men = waxing.getByRole("table", { name: "Uomo" });
  await expect(men).toBeVisible();
  await expect(men.getByRole("row", { name: /Schiena/ })).toContainText("20");
  await expect(waxing.getByRole("table", { name: "Donna" }).getByRole("row", { name: /Gamba intera/ })).toContainText("25");
});

test("massaggi su mobile: prezzo visibile senza aprire la fisarmonica", async ({ page }) => {
  const summary = page.locator("#massaggi summary").first();
  await summary.scrollIntoViewIfNeeded();
  await expect(summary).toContainText("Massaggio rilassante");
  await expect(summary).toContainText("45");
});

test("CTA WhatsApp con messaggio del trattamento e data-service", async ({ page }) => {
  const massage = page.locator('#massaggi [data-service="massaggio-rilassante"] a').first();
  expect(textOf(await massage.getAttribute("href"))).toContain("Massaggio rilassante");

  const waxing = page.locator('#cerette [data-service="ceretta"] a');
  await expect(waxing).toHaveCount(1);
  expect(textOf(await waxing.getAttribute("href"))).toContain("ceretta");
});

test("ogni link WhatsApp sta dentro un data-service", async ({ page }) => {
  const orphans = await page
    .locator('a[href^="https://wa.me/"]')
    .evaluateAll((links) => links.filter((link) => !link.closest("[data-service]")).length);
  expect(orphans).toBe(0);
});

test("nessun testo di posizione nella pagina", async ({ page }) => {
  const body = await page.locator("body").innerText();
  expect(body.match(/\b(zona|città|mappa|posizione)\b/i)).toBeNull();
  const jsonLd = await page.locator('script[type="application/ld+json"]').textContent();
  expect(jsonLd).toContain('"BeautySalon"');
  expect(jsonLd).not.toContain("addressLocality");
});

test("FAQ apribili e card Dove senza indirizzo", async ({ page }) => {
  const question = page.getByText("Dove si trova lo studio?");
  await question.scrollIntoViewIfNeeded();
  await question.click();
  await expect(page.getByText(/te lo mando su WhatsApp/)).toBeVisible();
  await expect(page.locator("#contatti")).toContainText("L'indirizzo te lo invio su WhatsApp");
});

test("nessuno scroll orizzontale a 375px", async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
