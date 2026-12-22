import { expect, test } from "@playwright/test";

/* Cerette nel motore di Safari: larghezza del listino e barra dopo un salto istantaneo. */

test.use({ browserName: "webkit" });

for (const size of ["100%", "150%"]) {
  test(`#31 WebKit: nessuno scroll orizzontale a 320px, testo ${size}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    // Dimensione già nell'HTML: cambiata a pagina aperta, WebKit non ricalcola le celle (72px invece di 108).
    await page.route("**/", async (route) => {
      const response = await route.fetch();
      const style = `<style>html { font-size: ${size} !important; }</style></head>`;
      await route.fulfill({ response, body: (await response.text()).replace("</head>", style) });
    });
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(size === "150%" ? "24px" : "16px");
    const table = page.locator("#cerette").getByRole("table", { name: "Donna" });
    await table.getByRole("button", { name: "Ascelle" }).tap();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}

test("#31 WebKit: schermo basso, dopo il salto alle cerette la barra c'è", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const bar = page.locator("[data-mobile-booking-bar]");
  await expect(bar).toHaveAttribute("inert", "");
  await page.evaluate(() => document.querySelector("#cerette")!.scrollIntoView({ behavior: "instant" }));
  await page.locator("#cerette").getByRole("table", { name: "Donna" }).getByRole("button", { name: "Ascelle" }).tap();
  await expect(bar.getByRole("link")).toHaveText(/1 parte · 10\s€/);
  await expect(bar.getByRole("link")).toBeInViewport();
});
