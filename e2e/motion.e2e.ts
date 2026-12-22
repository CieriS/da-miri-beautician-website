import { expect, test, type Page } from "@playwright/test";

/*
 * Animazioni mai a scapito dei contenuti: con "Riduci movimento" (default del progetto,
 * vedi playwright.config.ts) e senza JavaScript ogni testo resta visibile, senza
 * opacità ridotta, maschere o trasformazioni pendenti.
 */

/** Testi nascosti: elemento con testo proprio o un suo antenato con opacità < 1, clip-path o visibility. */
async function hiddenTexts(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const isHidden = (element: Element | null): boolean => {
      for (let node = element; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (Number(style.opacity) < 0.99 || style.visibility === "hidden") return true;
        if (style.clipPath !== "none" && !style.clipPath.includes("inset(0px")) return true;
      }
      return false;
    };
    const selector = "main h1, main h2, main h3, main p, main li, main th, main td, main dt, main dd, main summary, footer h2, footer p";
    return [...document.querySelectorAll(selector)]
      .filter((element) => element.closest("[aria-hidden='true'], details:not([open]) > :not(summary), .sr-only") === null)
      .filter((element) => (element as HTMLElement).innerText.trim().length > 0)
      .filter((element) => isHidden(element))
      .map((element) => (element as HTMLElement).innerText.trim().slice(0, 60));
  });
}

/** Scorre tutta la pagina per attivare le rivelazioni allo scroll. */
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= height; y += 400) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(30);
  }
}

test.describe("riduci movimento", () => {
  test("tutto il testo è visibile, prima e dopo lo scroll", async ({ page }) => {
    await page.goto("/");
    expect(await hiddenTexts(page)).toEqual([]);
    await scrollThrough(page);
    expect(await hiddenTexts(page)).toEqual([]);
  });

  test("nessuna animazione attiva e 'Come funziona' non fissato", async ({ page }) => {
    await page.goto("/");
    const running = await page.evaluate(() =>
      document.getAnimations().filter((animation) => animation.playState === "running").length,
    );
    expect(running).toBe(0);
    const steps = page.locator(".steps-sticky");
    await expect(steps).toHaveCSS("position", "static");
    await expect(page.locator(".steps-art")).toBeHidden();
  });
});

test.describe("senza JavaScript", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "no-preference" });

  test("titolo della hero e sezioni leggibili", async ({ page }) => {
    await page.goto("/");
    // L'ingresso parola per parola è CSS e dura ~2 s: poi ogni parola è opaca.
    await page.waitForTimeout(2500);
    await expect(page.locator("h1")).toBeVisible();
    expect(await hiddenTexts(page)).toEqual([]);
  });
});

test.describe("con animazioni", () => {
  test.use({ reducedMotion: "no-preference" });

  test("la parte fissata di 'Come funziona' su mobile è ≤ 150vh e il testo è leggibile", async ({ page }) => {
    await page.goto("/");
    const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    test.skip(!supported, "scroll-driven animations non supportate");
    const { ratio } = await page.locator(".steps-scroll").evaluate((element) => ({
      ratio: element.getBoundingClientRect().height / window.innerHeight,
    }));
    expect(ratio).toBeLessThanOrEqual(1.5);
    await page.locator(".steps-scroll").scrollIntoViewIfNeeded();
    for (const item of await page.locator(".steps-item").all()) {
      await expect(item).toHaveCSS("opacity", "1");
    }
  });

  // issue #24: quella dei contatti era sempre completa, le altre seguivano lo scroll.
  for (const viewport of [{ width: 320, height: 640 }, { width: 375, height: 812 }, { width: 1280, height: 800 }]) {
    test(`ogni sottolineatura si disegna scorrendo, a ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
      test.skip(!supported, "scroll-driven animations non supportate");
      const strokes = page.locator("[data-reveal] .stroke-accent").filter({ visible: true });
      const count = await strokes.count();
      expect(count).toBeGreaterThan(3);
      for (let index = 0; index < count; index += 1) {
        const stroke = strokes.nth(index);
        /** Larghezza della sottolineatura (in %) con la parola a `share` dell'altezza dello schermo. */
        const drawnAt = (share: number) =>
          stroke.evaluate(async (element, at) => {
            const { top } = element.getBoundingClientRect();
            window.scrollTo({ top: window.scrollY + top - window.innerHeight * at, behavior: "instant" });
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            return parseFloat(getComputedStyle(element).backgroundSize);
          }, share);
        const name = (await stroke.innerText()).trim();
        // Sotto di un decimo: comparendo, il titolo sale di 28px. Non zero esatto: nella colonna
        // `sticky` delle recensioni (desktop) `view()` parte un po' prima.
        expect.soft(await drawnAt(1.1), `${name}: ancora sotto lo schermo`).toBeLessThan(20);
        const middle = await drawnAt(0.8);
        expect.soft(middle, `${name}: a metà`).toBeGreaterThan(5);
        expect.soft(middle, `${name}: a metà`).toBeLessThan(95);
        expect.soft(await drawnAt(0.3), `${name}: in alto`).toBe(100);
      }
    });
  }

  // issue #24: senza `flow-root`, `overflow-clip` allungava il footer e scopriva il nome intero.
  for (const width of [375, 1280]) {
    test(`il nome gigante resta tagliato dal fondo della pagina, a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const { cut, expected } = await page.locator("#contatti").evaluate((footer) => {
        const name = footer.querySelector<HTMLElement>(":scope > p[aria-hidden]")!;
        return {
          cut: name.getBoundingClientRect().bottom - footer.getBoundingClientRect().bottom,
          expected: parseFloat(getComputedStyle(name).fontSize) * 0.2,
        };
      });
      expect(cut).toBeCloseTo(expected, 0);
    });
  }

  test("nessuno spostamento del layout durante caricamento e scroll (CLS < 0.02)", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await scrollThrough(page);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls).toBeLessThan(0.02);
  });
});
