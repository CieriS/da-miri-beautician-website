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

/**
 * Tocco breve con il dito (non il mouse tenuto premuto): scala minima raggiunta, letta a ogni
 * fotogramma dal riquadro reale, quindi valida sia per `scale` CSS sia per Framer Motion.
 * Il clic è bloccato: conta il movimento, non la navigazione.
 */
async function minScaleOnTap(page: Page, target: Locator, holdMs = 60): Promise<number> {
  await target.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await waitForStill(target);
  const box = await target.boundingBox();
  if (!box) throw new Error("elemento senza box");
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const recording = await target.evaluateHandle((element) => {
    const width = element.getBoundingClientRect().width;
    const state = { min: 1, pressed: false, done: false };
    element.addEventListener("click", (event) => event.preventDefault(), { once: true });
    element.addEventListener("pointerdown", () => (state.pressed = true), { once: true });
    const start = performance.now();
    const sample = () => {
      state.min = Math.min(state.min, element.getBoundingClientRect().width / width);
      if (performance.now() - start < 900) requestAnimationFrame(sample);
      else state.done = true;
    };
    sample();
    return state;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await page.waitForTimeout(holdMs);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => recording.evaluate((state) => state.done)).toBe(true);
  expect(await recording.evaluate((state) => state.pressed), "il tocco deve arrivare all'elemento").toBe(true);
  return recording.evaluate((state) => state.min);
}

/** Aspetta che l'elemento sia fermo (fine della comparsa allo scroll). */
async function waitForStill(target: Locator): Promise<void> {
  await target.evaluate(
    (element) =>
      new Promise<void>((resolve) => {
        let last = "";
        let still = 0;
        const check = () => {
          const { x, y, width } = element.getBoundingClientRect();
          const now = [x, y, width].map((value) => value.toFixed(2)).join();
          still = now === last ? still + 1 : 0;
          last = now;
          if (still >= 10) resolve();
          else requestAnimationFrame(check);
        };
        check();
      }),
  );
}

/** Apre il secondo massaggio (il primo è già aperto) con la riga a `top` px dal bordo alto. */
async function recordOpening(page: Page, top: number) {
  const item = page.locator("#massaggi details").nth(1);
  await item.evaluate(
    (element, y) => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - y, behavior: "instant" }),
    top,
  );
  await waitForStill(item);
  const before = await item.evaluate((element) => {
    const { top: y, height } = element.getBoundingClientRect();
    const state = { heights: [] as number[], done: false };
    (window as unknown as { opening: typeof state }).opening = state;
    let openedAt = 0;
    const sample = () => {
      if ((element as HTMLDetailsElement).open) {
        openedAt ||= performance.now();
        state.heights.push(element.getBoundingClientRect().height);
      }
      if (!openedAt || performance.now() - openedAt < 900) requestAnimationFrame(sample);
      else state.done = true;
    };
    sample();
    return { top: y, height };
  });
  await item.locator("summary").tap();
  const read = () => page.evaluate(() => (window as unknown as { opening: { heights: number[]; done: boolean } }).opening);
  await expect.poll(async () => (await read()).done).toBe(true);
  const { heights } = await read();
  const after = await item.evaluate((element) => {
    const { top: y, height } = element.getBoundingClientRect();
    return { top: y, height };
  });
  const between = heights.filter((height) => height > before.height + 5 && height < after.height - 5);
  return { before, after, between };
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
    expect(Number(scale)).toBeCloseTo(0.97, 3);
  });

  test("premere il menu lo rimpicciolisce e rilasciando torna com'era", async ({ page }) => {
    await page.goto("/");
    const menu = page.locator("header button[aria-controls='mobile-nav']");
    expect(Number(await scaleWhilePressed(page, menu))).toBeCloseTo(0.95, 3);
    // Il ritorno dura 0.45 s: si aspetta lo stato finale, non un tempo fisso.
    await expect.poll(() => menu.evaluate((element) => getComputedStyle(element).scale)).toBe("none");
  });

  // NT-2026-12-20-touch-feedback: con un tocco di 60 ms la scala arrivava solo a 0.987 (4px).
  const TAPPED: [string, string, number][] = [
    ["prenota nella hero", 'main section:first-of-type a[href*="wa.me"]', 0.97],
    ["tema", "header button[aria-label*='tema' i]", 0.93],
    ["menu", "header button[aria-controls='mobile-nav']", 0.96],
    ["riga di un massaggio", "#massaggi summary", 0.975],
  ];
  for (const [name, selector, max] of TAPPED) {
    test(`un tocco breve si vede: ${name}`, async ({ page }) => {
      await page.goto("/");
      expect(await minScaleOnTap(page, page.locator(selector).first())).toBeLessThanOrEqual(max);
    });
  }

  // NT-2026-12-20-touch-feedback: l'altezza scattava e la riga toccata usciva dallo schermo.
  for (const top of [220, 550]) {
    test(`aprire un massaggio a ${top}px: altezza graduale e riga ferma`, async ({ page }) => {
      await page.goto("/");
      const { before, after, between } = await recordOpening(page, top);
      expect(after.height).toBeGreaterThan(before.height + 200);
      expect(between.length).toBeGreaterThanOrEqual(5);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
    });
  }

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

  // NT-2026-12-20-touch-feedback: i bottoni di Framer Motion scattavano comunque a 0.97 e 0.9.
  for (const [name, selector] of [
    ["prenota nella hero", 'main section:first-of-type a[href*="wa.me"]'],
    ["tema", "header button[aria-label*='tema' i]"],
  ]) {
    test(`toccare non muove: ${name}`, async ({ page }) => {
      await page.goto("/");
      expect(await minScaleOnTap(page, page.locator(selector).first())).toBeGreaterThan(0.999);
    });
  }

  test("aprire un massaggio è immediato e la riga resta ferma", async ({ page }) => {
    await page.goto("/");
    const { before, after, between } = await recordOpening(page, 220);
    expect(between).toEqual([]);
    expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
  });
});
