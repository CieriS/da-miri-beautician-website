import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * Feedback al tocco: ogni controllo si "preme" (scale) e il contenuto di un servizio aperto
 * entra con un movimento breve. Con "Riduci movimento" niente di tutto questo.
 */

/** Controlli nativi che usano la classe `.press` (i `Button` e il tema usano Framer Motion). */
const PRESSABLE = "main summary, main button, header button:not([aria-label*='tema' i])";

/** Scala calcolata mentre il puntatore tiene premuto l'elemento. */
async function scaleWhilePressed(page: Page, target: Locator): Promise<string> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error("elemento senza box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  const scale = await target.evaluate((element) => getComputedStyle(element).scale);
  await page.mouse.up();
  return scale;
}

/** Nomi delle animazioni CSS attive sul contenuto del primo servizio chiuso, dopo averlo aperto. */
async function openSecondMassage(page: Page): Promise<string[]> {
  const item = page.locator("#massaggi details").nth(1);
  await item.locator("summary").click();
  await expect(item).toHaveAttribute("open", "");
  return item.locator(".expand-body").evaluate((element) =>
    element.getAnimations().map((animation) => (animation as CSSAnimation).animationName ?? ""),
  );
}

test.describe("con animazioni", () => {
  test.use({ reducedMotion: "no-preference" });

  test("ogni controllo nativo ha il feedback di pressione", async ({ page }) => {
    await page.goto("/");
    const missing = await page.locator(PRESSABLE).evaluateAll((elements) =>
      elements
        .filter((element) => (element as HTMLElement).offsetParent !== null)
        .filter((element) => !element.classList.contains("press"))
        .map((element) => element.outerHTML.slice(0, 80)),
    );
    expect(missing).toEqual([]);
  });

  test("premere una riga della fisarmonica la rimpicciolisce appena", async ({ page }) => {
    await page.goto("/");
    const scale = await scaleWhilePressed(page, page.locator("#massaggi summary").nth(1));
    expect(Number(scale)).toBeCloseTo(0.985, 3);
  });

  test("premere il menu lo rimpicciolisce e rilasciando torna com'era", async ({ page }) => {
    await page.goto("/");
    const menu = page.locator("header button[aria-controls='mobile-nav']");
    expect(Number(await scaleWhilePressed(page, menu))).toBeCloseTo(0.95, 3);
    await page.waitForTimeout(300);
    expect(await menu.evaluate((element) => getComputedStyle(element).scale)).toBe("none");
  });

  test("aprire un massaggio fa entrare il contenuto", async ({ page }) => {
    await page.goto("/");
    expect(await openSecondMassage(page)).toContain("expand-in");
    // Finita l'entrata, il testo è pieno e al suo posto.
    const body = page.locator("#massaggi details").nth(1).locator(".expand-body");
    await expect(body).toHaveCSS("opacity", "1");
    await expect
      .poll(() => body.evaluate((element) => getComputedStyle(element).translate))
      .toMatch(/^(none|0px)$/);
  });
});

test.describe("riduci movimento", () => {
  test("nessuna pressione né entrata animata", async ({ page }) => {
    await page.goto("/");
    expect(await scaleWhilePressed(page, page.locator("#massaggi summary").nth(2))).toBe("none");
    expect(await openSecondMassage(page)).toEqual([]);
  });
});
