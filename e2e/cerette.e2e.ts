import { expect, test, type Page } from "@playwright/test";

/* Selezione delle voci di ceretta (#31) e risparmio dei pacchetti (#33), a 375px. */

const textOf = (href: string | null) => (href ? new URL(href).searchParams.get("text") : null);
const row = (page: Page, table: string, name: string | RegExp) =>
  page.locator("#cerette").getByRole("table", { name: table }).getByRole("button", { name });
const bar = (page: Page) => page.locator("[data-mobile-booking-bar]");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.locator("#cerette").scrollIntoViewIfNeeded();
});

test("#31 un tocco sulla riga sceglie la voce; totale nella barra e messaggio con l'elenco", async ({ page }) => {
  const armpits = row(page, "Donna", "Ascelle");
  await expect(armpits).toHaveAttribute("aria-pressed", "false");
  await armpits.tap();
  await expect(armpits).toHaveAttribute("aria-pressed", "true");
  // Anche toccando il prezzo, lontano dal nome.
  await page.locator("#cerette").getByRole("table", { name: "Donna" }).getByRole("row", { name: "Inguine 12" }).getByRole("cell").tap();
  await expect(row(page, "Donna", /^Inguine$/)).toHaveAttribute("aria-pressed", "true");

  const link = bar(page).getByRole("link");
  await expect(link).toHaveText(/Prenota 2 parti · 22\s€/);
  await expect(link).toBeInViewport();
  await expect(link).toHaveAccessibleName(/Prenota 2 parti · 22\s€ \(si apre WhatsApp\)/);
  expect(textOf(await link.getAttribute("href"))).toBe(
    "Ciao Miriana! Vorrei prenotare: ceretta donna (ascelle, inguine), totale 22 €. Quando hai disponibilità?",
  );
  await expect(bar(page).locator('[data-service="ceretta"] a')).toHaveCount(1);
});

test("#31 con una selezione un solo bottone per prenotare, senza torna quello di sempre", async ({ page }) => {
  const own = page.locator('#cerette [data-service="ceretta"] a');
  const usual = await own.getAttribute("href");
  await expect(own).toBeVisible();

  const back = row(page, "Uomo", "Schiena");
  await back.tap();
  await expect(own).toBeHidden();
  await expect(bar(page).getByRole("link")).toHaveText(/1 parte/);

  await back.tap();
  await expect(own).toBeVisible();
  expect(await own.getAttribute("href")).toBe(usual);
  expect(textOf(usual)).toContain("una ceretta");
  await expect(bar(page).locator('[data-service="generale"] a')).toHaveCount(1);
  await expect(page.locator("[data-wax-summary]")).toBeEmpty();
});

test("#31 le voci di un pacchetto prendono il suo prezzo, con \"da\" se una voce è variabile", async ({ page }) => {
  for (const name of ["Gamba intera", /^Inguine$/, "Ascelle"]) await row(page, "Donna", name).tap();
  const pack = row(page, "Pacchetti", /Gamba intera \+ inguine \+ ascelle/);
  await expect(pack).toHaveAttribute("aria-pressed", "true");
  await expect(bar(page)).toContainText(/Prezzo pacchetto · Risparmi 7\s€/);
  await expect(bar(page).getByRole("link")).toHaveText(/3 parti · 40\s€/);

  await row(page, "Uomo", /Gambe intere/).tap();
  await expect(bar(page).getByRole("link")).toHaveText(/4 parti · da 70\s€/);

  // Togliere una voce del pacchetto riporta le altre al prezzo singolo.
  await row(page, "Donna", "Ascelle").tap();
  await expect(pack).toHaveAttribute("aria-pressed", "false");
  await expect(bar(page).getByRole("link")).toHaveText(/3 parti · da 67\s€/);
});

test("#31 da tastiera: Spazio sceglie, il riepilogo è annunciato, Azzera riporta il focus alla CTA", async ({ page }) => {
  const live = page.locator("#cerette [aria-live='polite']");
  await expect(live).toHaveCount(1);
  const armpits = row(page, "Donna", "Ascelle");
  await armpits.focus();
  await page.keyboard.press("Space");
  await expect(armpits).toHaveAttribute("aria-pressed", "true");
  await expect(live).toContainText(/1 parte · 10\s€/);
  await expect(armpits).toHaveAccessibleDescription(/Donna 10\s€/);

  await page.getByRole("button", { name: "Azzera la scelta" }).press("Enter");
  await expect(armpits).toHaveAttribute("aria-pressed", "false");
  await expect(live).toBeEmpty();
  await expect(page.locator('#cerette [data-service="ceretta"] a')).toBeFocused();
});

test("#31 gamba intera prende il posto di mezza gamba, con una nota visibile e annunciata", async ({ page }) => {
  await row(page, "Donna", "Mezza gamba").tap();
  await row(page, "Donna", "Gamba intera").tap();
  await expect(row(page, "Donna", "Mezza gamba")).toHaveAttribute("aria-pressed", "false");
  await expect(bar(page).getByRole("link")).toHaveText(/1 parte · 25\s€/);
  const note = "Gamba intera al posto di Mezza gamba";
  await expect(bar(page).getByText(note)).toBeInViewport();
  await expect(page.locator("#cerette [aria-live='polite']")).toContainText(note);

  // Il pacchetto con la mezza gamba fa il cambio inverso; la nota sparisce al tocco successivo.
  await row(page, "Pacchetti", /Mezza gamba \+ ascelle/).tap();
  await expect(row(page, "Donna", "Gamba intera")).toHaveAttribute("aria-pressed", "false");
  await expect(bar(page)).toContainText("Mezza gamba al posto di Gamba intera");
  const link = bar(page).getByRole("link");
  expect(textOf(await link.getAttribute("href"))).toContain('pacchetto "Mezza gamba + ascelle", totale 22 €');
  await row(page, "Donna", "Braccia").tap();
  await expect(bar(page)).not.toContainText("al posto di");
});

test("#31 righe alte almeno 44px", async ({ page }) => {
  const heights = await page.locator("#cerette tbody tr").evaluateAll((rows) => rows.map((el) => el.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(10);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(44);
});

test("#33 il risparmio si legge sul pacchetto", async ({ page }) => {
  await expect(row(page, "Pacchetti", /Mezza gamba \+ ascelle/)).toContainText(/Risparmi 3\s€/);
  await expect(page.locator("#cerette").getByRole("table", { name: "Donna" })).not.toContainText("Risparmi");
});

test.describe("senza JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("#31 il listino resta leggibile", async ({ page }) => {
    const women = page.locator("#cerette").getByRole("table", { name: "Donna" });
    await expect(women).toBeVisible();
    await expect(women.getByRole("row", { name: /Gamba intera/ })).toContainText("25");
    await expect(page.locator('#cerette [data-service="ceretta"] a')).toBeVisible();
    // Niente inviti a toccare: senza JavaScript non succederebbe nulla.
    await expect(page.getByText(/il totale si calcola da solo/)).toBeHidden();
    await expect(women.locator("button > span").first()).toBeHidden();
  });
});

for (const size of ["100%", "150%"]) {
  test(`#31 nessuno scroll orizzontale a 320px con una selezione, testo ${size}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.addStyleTag({ content: `html { font-size: ${size} !important; }` });
    for (const button of await page.locator("#cerette table button").all()) {
      if ((await button.getAttribute("aria-pressed")) === "false") await button.tap();
    }
    await expect(bar(page).getByRole("link")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const link = await bar(page).getByRole("link").boundingBox();
    expect(link!.x).toBeGreaterThanOrEqual(0);
    expect(link!.x + link!.width).toBeLessThanOrEqual(320);
  });
}

test("#31 schermo basso: dopo il salto dal menu alle cerette la barra c'è, con la selezione", async ({ page }) => {
  // CTA della hero sotto la prima schermata: con un salto istantaneo non è mai visibile.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const actions = page.locator('[data-booking-bar="after"]');
  expect((await actions.boundingBox())!.y).toBeGreaterThanOrEqual(568);
  await expect(bar(page)).toHaveAttribute("inert", "");

  await page.evaluate(() => document.querySelector("#cerette")!.scrollIntoView({ behavior: "instant" }));
  await row(page, "Donna", "Ascelle").tap();
  await expect(bar(page).getByRole("link")).toHaveText(/1 parte · 10\s€/);
  await expect(bar(page)).not.toHaveAttribute("inert");
  await expect(bar(page).getByRole("link")).toBeInViewport();
});

test("#31 da tablet in su, senza barra, il totale è nel bottone della sezione", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await row(page, "Donna", "Ascelle").click();
  await expect(bar(page)).toBeHidden();
  await expect(page.locator('#cerette [data-service="ceretta"] a')).toHaveText(/Prenota 1 parte · 10\s€/);
});
