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
  // Fine della transizione di pressione, se c'è: non un tempo fisso, che sotto carico non basta.
  await page.waitForTimeout(100);
  const scale = await target.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished.catch(() => undefined)));
    return getComputedStyle(element).scale;
  });
  await page.mouse.up();
  return scale;
}

/**
 * Pressione breve. In Chromium è un tocco vero (CDP). In WebKit il tocco di Playwright è istantaneo e
 * non attiva `:active`: si usa il puntatore, che prova gli stili ma non il gesto di Safari su iPhone.
 */
async function shortPress(page: Page, point: { x: number; y: number }, holdMs: number) {
  if (test.info().project.use.browserName !== "chromium") {
    await page.mouse.move(point.x, point.y);
    await page.mouse.down();
    await page.waitForTimeout(holdMs);
    await page.mouse.up();
    return;
  }
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await page.waitForTimeout(holdMs);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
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
    // Fermato qui: React non deve chiudere il menu o cambiare la scelta mentre si misura.
    element.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, { once: true });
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
  await shortPress(page, point, holdMs);
  await expect.poll(() => recording.evaluate((state) => state.done)).toBe(true);
  expect(await recording.evaluate((state) => state.pressed), "il tocco deve arrivare all'elemento").toBe(true);
  return recording.evaluate((state) => state.min);
}

interface TapLook {
  rest: { width: number; color: string };
  /** Larghezza minima e colori del testo visti nei 400 ms dal tocco. */
  minWidth: number;
  colors: string[];
}

/**
 * Aspetto durante un tocco di 60 ms, letto a ogni fotogramma anche dopo il rilascio: con il dito
 * il browser attiva `:active` in ritardo, spesso solo quando il dito si alza. Il clic è bloccato.
 */
async function lookOnTap(page: Page, target: Locator): Promise<TapLook> {
  await target.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  await waitForStill(target);
  const box = await target.boundingBox();
  if (!box) throw new Error("elemento senza box");
  const recording = await target.evaluateHandle((element) => {
    const read = () => ({ width: element.getBoundingClientRect().width, color: getComputedStyle(element).color });
    const rest = read();
    const state = { rest, minWidth: rest.width, colors: [] as string[], done: false };
    element.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, { once: true });
    const start = performance.now();
    const sample = () => {
      const { width, color } = read();
      state.minWidth = Math.min(state.minWidth, width);
      if (color !== rest.color && !state.colors.includes(color)) state.colors.push(color);
      if (performance.now() - start < 400) requestAnimationFrame(sample);
      else state.done = true;
    };
    sample();
    return state;
  });
  await shortPress(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, 60);
  await expect.poll(() => recording.evaluate((state) => state.done)).toBe(true);
  return recording.jsonValue();
}

/** Link, bottoni e righe visibili in `root` che, toccati, non cambiano né misura né colore del testo. */
async function withoutFeedback(page: Page, root: string): Promise<string[]> {
  const targets = page.locator(root).locator("a, button, summary").filter({ visible: true });
  const count = await targets.count();
  expect(count).toBeGreaterThan(0);
  const still: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const target = targets.nth(index);
    const { rest, minWidth, colors } = await lookOnTap(page, target);
    if (minWidth < rest.width * 0.985 || colors.length > 0) continue;
    still.push(await target.evaluate((element) => element.getAttribute("aria-label") ?? (element as HTMLElement).innerText));
  }
  return still;
}

async function openMenu(page: Page) {
  await page.locator("header button[aria-controls='mobile-nav']").click();
  await expect(page.locator("#mobile-nav")).toHaveCSS("opacity", "1");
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

/** Porta il secondo massaggio (il primo è già aperto) con la riga a `top` px dal bordo alto. */
async function secondMassageAt(page: Page, top: number): Promise<Locator> {
  const item = page.locator("#massaggi details").nth(1);
  await item.evaluate(
    (element, y) => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - y, behavior: "instant" }),
    top,
  );
  await waitForStill(item);
  return item;
}

/** Altezze a ogni fotogramma da quando `toggle` apre o chiude la voce, con posizione prima e dopo. */
async function recordToggle(item: Locator, toggle: () => Promise<void>) {
  const measure = () =>
    item.evaluate((element) => {
      const { top, height } = element.getBoundingClientRect();
      return { top, height };
    });
  const before = await measure();
  const recording = await item.evaluateHandle((element) => {
    const state = { heights: [] as number[], done: false };
    element.addEventListener(
      "click",
      () => {
        const start = performance.now();
        const sample = () => {
          state.heights.push(element.getBoundingClientRect().height);
          if (performance.now() - start < 900) requestAnimationFrame(sample);
          else state.done = true;
        };
        requestAnimationFrame(sample);
      },
      { once: true },
    );
    return state;
  });
  await toggle();
  await expect.poll(() => recording.evaluate((state) => state.done)).toBe(true);
  const after = await measure();
  const low = Math.min(before.height, after.height) + 5;
  const high = Math.max(before.height, after.height) - 5;
  const heights = await recording.evaluate((state) => state.heights);
  return { before, after, between: heights.filter((height) => height > low && height < high) };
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
    ["riga di una domanda", "details:not(#massaggi details) summary", 0.975],
    ["opzione di Scegli", "main button[aria-pressed]", 0.96],
    // issue #21
    ["prezzo nella hero", '#top a[href="#massaggi"]', 0.96],
  ];
  for (const [name, selector, max] of TAPPED) {
    test(`un tocco breve si vede: ${name}`, async ({ page }) => {
      test.skip(
        name === "tema" && test.info().project.use.browserName !== "chromium",
        "con il puntatore il tema ruota in hover e il riquadro misurato si allarga",
      );
      await page.goto("/");
      expect(await minScaleOnTap(page, page.locator(selector).first())).toBeLessThanOrEqual(max);
    });
  }

  test("un tocco breve si vede: voce del menu (issue #21)", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    expect(await minScaleOnTap(page, page.locator("#mobile-nav nav a").first())).toBeLessThanOrEqual(0.975);
  });

  // issue #21: vale per ogni link e bottone della pagina, anche per quelli aggiunti domani.
  for (const [name, width, root] of [
    ["header", 375, "header"],
    ["contenuto", 375, "main"],
    ["contatti", 375, "footer"],
    ["header da tablet", 820, "header"],
  ] as const) {
    test(`ogni elemento toccabile reagisce a un tocco breve: ${name}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/");
      // Anche i "Prenota" dentro i massaggi e le domande chiusi.
      await page.locator("details").evaluateAll((items) => items.forEach((item) => item.setAttribute("open", "")));
      expect(await withoutFeedback(page, root)).toEqual([]);
    });
  }

  test("ogni elemento toccabile reagisce a un tocco breve: barra di prenotazione", async ({ page }) => {
    await page.goto("/");
    await page.locator("#massaggi").evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
    const bar = page.locator(".fixed.bottom-0");
    await expect(bar.locator("a")).toBeInViewport();
    expect(await withoutFeedback(page, ".fixed.bottom-0")).toEqual([]);
  });

  test("ogni elemento toccabile reagisce a un tocco breve: menu", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    expect(await withoutFeedback(page, "#mobile-nav")).toEqual([]);
  });

  test("i link di testo cambiano colore senza muoversi, e poi tornano com'erano (issue #21)", async ({ page }) => {
    await page.goto("/");
    for (const selector of ["header .logo-link", '#contatti nav a[href="#top"]']) {
      const link = page.locator(selector);
      const { rest, minWidth, colors } = await lookOnTap(page, link);
      expect(colors.length, selector).toBeGreaterThan(0);
      expect(minWidth, selector).toBeCloseTo(rest.width, 1);
      await expect(link).toHaveCSS("color", rest.color);
    }
  });

  // NT-2026-12-20-touch-feedback: l'altezza scattava e la riga toccata usciva dallo schermo.
  for (const top of [220, 550]) {
    test(`aprire un massaggio a ${top}px: altezza graduale e riga ferma`, async ({ page }) => {
      await page.goto("/");
      const item = await secondMassageAt(page, top);
      const { before, after, between } = await recordToggle(item, () => item.locator("summary").tap());
      expect(after.height).toBeGreaterThan(before.height + 200);
      expect(between.length).toBeGreaterThanOrEqual(5);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
      // Deciso il 2026-12-20: il massaggio già aperto resta aperto.
      await expect(page.locator("#massaggi details").first()).toHaveAttribute("open", "");
    });
  }

  test("chiudere e riaprire un massaggio è graduale anche al secondo giro", async ({ page }) => {
    await page.goto("/");
    const item = await secondMassageAt(page, 220);
    const summary = item.locator("summary");
    const closed = (await item.boundingBox())?.height ?? 0;
    await recordToggle(item, () => summary.tap());
    for (const open of [false, true, false]) {
      const { before, after, between } = await recordToggle(item, () => summary.tap());
      expect(between.length).toBeGreaterThanOrEqual(5);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
      expect(await item.evaluate((element) => (element as HTMLDetailsElement).open)).toBe(open);
    }
    expect((await item.boundingBox())?.height).toBeCloseTo(closed, 0);
  });

  test("da tastiera un massaggio si apre in modo graduale", async ({ page }) => {
    await page.goto("/");
    const item = await secondMassageAt(page, 220);
    const { between } = await recordToggle(item, () => item.locator("summary").press("Enter"));
    expect(between.length).toBeGreaterThanOrEqual(5);
    await expect(item).toHaveAttribute("open", "");
  });

  test("richiudere un massaggio mentre si apre lo lascia chiuso e pulito", async ({ page }) => {
    await page.goto("/");
    const item = await secondMassageAt(page, 220);
    const closed = (await item.boundingBox())?.height ?? 0;
    await item.evaluate(async (element) => {
      const summary = element.querySelector("summary");
      summary?.click();
      await new Promise((resolve) => setTimeout(resolve, 150));
      summary?.click();
    });
    await expect(item).not.toHaveAttribute("open");
    await expect.poll(async () => (await item.boundingBox())?.height).toBeCloseTo(closed, 0);
    expect(await item.evaluate((element) => element.getAnimations().length)).toBe(0);
  });

  test("una domanda frequente si apre e si chiude in modo graduale", async ({ page }) => {
    await page.goto("/");
    const item = page.locator("details:not(#massaggi details)").last();
    await item.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    await waitForStill(item);
    for (const open of [true, false]) {
      const { before, after, between } = await recordToggle(item, () => item.locator("summary").tap());
      expect(await item.evaluate((element) => (element as HTMLDetailsElement).open)).toBe(open);
      expect(between.length).toBeGreaterThanOrEqual(5);
      expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
    }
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

  // NT-2026-12-20-touch-feedback: i bottoni di Framer Motion scattavano comunque a 0.97 e 0.9.
  for (const [name, selector] of [
    ["prenota nella hero", 'main section:first-of-type a[href*="wa.me"]'],
    ["tema", "header button[aria-label*='tema' i]"],
    ["prezzo nella hero", '#top a[href="#massaggi"]'],
    ["logo", "header .logo-link"],
    ["torna su", '#contatti nav a[href="#top"]'],
  ]) {
    test(`toccare non muove: ${name}`, async ({ page }) => {
      await page.goto("/");
      expect(await minScaleOnTap(page, page.locator(selector).first())).toBeGreaterThan(0.999);
    });
  }

  test("toccare non muove: voce del menu", async ({ page }) => {
    await page.goto("/");
    await openMenu(page);
    expect(await minScaleOnTap(page, page.locator("#mobile-nav nav a").first())).toBeGreaterThan(0.999);
  });

  test("aprire un massaggio è immediato e la riga resta ferma", async ({ page }) => {
    await page.goto("/");
    const item = await secondMassageAt(page, 220);
    const { before, after, between } = await recordToggle(item, () => item.locator("summary").tap());
    expect(after.height).toBeGreaterThan(before.height + 200);
    expect(between).toEqual([]);
    expect(Math.abs(after.top - before.top)).toBeLessThanOrEqual(2);
  });
});

// issue #19: l'area da toccare era 32px di altezza e 18-36px di larghezza.
test.describe("pallini delle recensioni", () => {
  for (const width of [320, 375, 414]) {
    test(`area di tocco di almeno 44×44px, senza sovrapposizioni, a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/");
      const dots = page.locator("#recensioni button");
      const boxes = await dots.evaluateAll((elements) =>
        elements.map((element) => {
          const { left, right, width: w, height } = element.getBoundingClientRect();
          return { left, right, width: w, height };
        }),
      );
      expect(boxes.length).toBeGreaterThan(1);
      boxes.forEach((box, index) => {
        expect.soft(box.width, `pallino ${index + 1}`).toBeGreaterThanOrEqual(44);
        expect.soft(box.height, `pallino ${index + 1}`).toBeGreaterThanOrEqual(44);
        expect.soft(box.left).toBeGreaterThanOrEqual(boxes[index - 1]?.right ?? 0);
        expect.soft(box.right).toBeLessThanOrEqual(width);
      });
      // Il pallino che si vede resta piccolo: cresce solo l'area.
      expect((await dots.last().locator("span").boundingBox())?.height).toBeCloseTo(6, 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }

  test("toccare il bordo dell'area porta a quella recensione", async ({ page }) => {
    await page.goto("/");
    const dot = page.locator("#recensioni button").nth(2);
    await dot.scrollIntoViewIfNeeded();
    await dot.tap({ position: { x: 3, y: 3 } });
    await expect(dot).toHaveAttribute("aria-current", "true");
  });
});
