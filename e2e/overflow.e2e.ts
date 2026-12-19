import { expect, test, type Page } from "@playwright/test";

/*
 * Mai uno scroll orizzontale: tutta la pagina si legge in verticale, a ogni larghezza,
 * in chiaro e in scuro, con e senza animazioni, anche con il testo ingrandito dal
 * telefono (WCAG 1.4.4 e 1.4.10). Su mobile la viewport si allarga al contenuto, quindi
 * il confronto è con la larghezza impostata, non con `innerWidth`.
 */

const WIDTHS = [320, 360, 375, 390, 414, 768, 1280];
/** Testo di base: normale e ingrandito (125% e 150%, come "Testo grande" su iOS e Android). */
const TEXT_SIZES = ["100%", "125%", "150%"];

interface Overflow {
  scrollWidth: number;
  offenders: string[];
}

/** Scorre fino in fondo e restituisce la larghezza massima e gli elementi che sporgono. */
async function scanOverflow(page: Page, width: number): Promise<Overflow> {
  return page.evaluate(async (limit) => {
    const clippedByAncestor = (element: Element) => {
      for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
        if (/hidden|clip|auto|scroll/.test(getComputedStyle(node).overflowX)) return true;
      }
      return false;
    };
    let scrollWidth = 0;
    const offenders = new Set<string>();
    const height = document.documentElement.scrollHeight;
    for (let top = 0; top <= height; top += 300) {
      window.scrollTo({ top, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 40));
      scrollWidth = Math.max(scrollWidth, document.documentElement.scrollWidth);
      for (const element of document.body.querySelectorAll("*")) {
        const box = element.getBoundingClientRect();
        if (box.width === 0 || (box.right <= limit + 0.5 && box.left >= -0.5)) continue;
        if (clippedByAncestor(element)) continue;
        const name = String((element as SVGElement).className?.baseVal ?? element.className).slice(0, 50);
        offenders.add(`${element.tagName.toLowerCase()}.${name} ${(element.textContent ?? "").trim().slice(0, 30)}`);
      }
    }
    return { scrollWidth, offenders: [...offenders].slice(0, 10) };
  }, width);
}

for (const motion of ["reduce", "no-preference"] as const) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`nessuno scroll orizzontale · ${colorScheme} · movimento ${motion}`, () => {
      test.use({ colorScheme, reducedMotion: motion });

      for (const textSize of TEXT_SIZES) {
        test(`testo ${textSize}, da 320 a 1280px`, async ({ page }) => {
          for (const width of WIDTHS) {
            await page.setViewportSize({ width, height: 800 });
            await page.goto("/");
            await page.addStyleTag({ content: `html { font-size: ${textSize} !important; }` });
            const result = await scanOverflow(page, width);
            expect.soft(result, `${width}px, testo ${textSize}`).toEqual({ scrollWidth: width, offenders: [] });
          }
        });
      }
    });
  }
}
