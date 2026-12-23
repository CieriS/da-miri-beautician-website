import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

/*
 * issue #23: controllo automatico di accessibilità (axe), regole WCAG 2.1 A e AA, in chiaro e in
 * scuro, su telefono e desktop, anche con menu, massaggi e domande aperti e mentre si preme.
 * Trova solo una parte dei problemi: VoiceOver, tastiera e zoom restano da provare a mano (issue #4).
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

interface KnownViolation {
  rule: string;
  /** Selettore CSS dell'elemento (vale anche per ciò che contiene). */
  selector: string;
  /** Origine e data: perché è accettata. */
  reason: string;
}

/** Difetti accettati, elemento per elemento: mai spegnere una regola per tutta la pagina. */
const KNOWN_VIOLATIONS: KnownViolation[] = [
  {
    rule: "color-contrast",
    selector: "#contatti > p[aria-hidden='true']",
    reason: "issue #23, 2026-12-22: il nome gigante in fondo è pura decorazione, esclusa da WCAG 1.4.3",
  },
];

/**
 * axe non calcola il contrasto sopra pseudo-elementi, immagini di sfondo e testi sovrapposti: FAQ,
 * passi e parole con l'onda resterebbero "non determinati". Qui i fondi sono piatti e leggibili da axe.
 */
const FLAT_BACKGROUNDS = `
  .section-tint { background: var(--surface) }
  .section-tint::before { display: none !important }
  .stroke-accent { background-image: none !important }
  /* Il nome decorativo passa dietro alla barra finale invece che sopra. */
  #contatti > p[aria-hidden='true'] { position: relative; z-index: -1 }
`;

/**
 * Etichetta semitrasparente sulla foto della hero: al suo posto il colore che si vedrebbe sulla foto
 * peggiore (nera in chiaro; in scuro bianca, che `--image-filter` abbassa all'80%), partendo dal
 * fondo vero dell'elemento. Così un'opacità più bassa torna a far fallire il test.
 */
async function flattenCaption(page: Page) {
  await page.locator("#top figure").evaluate((caption) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = document.documentElement.classList.contains("dark") ? "#ccc" : "#000";
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = getComputedStyle(caption).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    (caption as HTMLElement).style.background = `rgb(${red} ${green} ${blue})`;
  });
}

/** Aspetta la fine delle dissolvenze: a metà, i colori letti da axe non sono quelli veri. */
async function settle(page: Page) {
  await page.evaluate(async () => {
    for (let quiet = 0; quiet < 10; ) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      quiet = document.getAnimations().some((animation) => animation.playState === "running") ? 0 : quiet + 1;
    }
  });
}

/**
 * Violazioni come `regola · elemento · dettaglio`; quelle note sono contate a parte. Anche un
 * contrasto che axe non sa determinare conta: un test verde deve voler dire "controllato".
 */
async function scan(page: Page, include?: string): Promise<{ found: string[]; known: Set<KnownViolation> }> {
  await settle(page);
  await page.addStyleTag({ content: FLAT_BACKGROUNDS });
  await flattenCaption(page);
  const builder = new AxeBuilder({ page }).withTags(WCAG);
  if (include) builder.include(include);
  const { violations, passes, incomplete } = await builder.analyze();
  expect(passes.map(({ id }) => id), "axe deve aver controllato il contrasto").toContain("color-contrast");
  const undecided = incomplete.filter(({ id }) => id === "color-contrast");
  const found: string[] = [];
  const known = new Set<KnownViolation>();
  for (const { id, nodes } of [...violations, ...undecided]) {
    for (const node of nodes) {
      const target = node.target.join(" ");
      const element = page.locator(target).first();
      const match = await Promise.all(
        KNOWN_VIOLATIONS.map(
          ({ rule, selector }) =>
            rule === id && element.evaluate((node, css) => node.closest(css) !== null, selector),
        ),
      );
      const accepted = KNOWN_VIOLATIONS[match.indexOf(true)];
      if (accepted) known.add(accepted);
      else found.push(`${id} · ${target} · ${node.any[0]?.message ?? node.failureSummary}`);
    }
  }
  return { found, known };
}

/** Apre un `<details>` chiuso e aspetta che lo sia davvero. */
async function open(item: Locator) {
  await item.locator("summary").click();
  await expect(item).toHaveAttribute("open", "");
}

const VIEWPORTS = [
  { name: "telefono 375px", use: { viewport: { width: 375, height: 812 } } },
  { name: "desktop 1280px", use: { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false } },
];

for (const colorScheme of ["light", "dark"] as const) {
  for (const { name, use } of VIEWPORTS) {
    test.describe(`accessibilità · ${colorScheme} · ${name}`, () => {
      test.use({ ...use, colorScheme });

      test.beforeEach(async ({ page }) => {
        await page.goto("/");
        await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${colorScheme}\\b`));
      });

      test("pagina appena aperta", async ({ page }) => {
        const { found, known } = await scan(page);
        expect(found).toEqual([]);
        // Un'eccezione che non serve più va tolta dall'elenco.
        expect(KNOWN_VIOLATIONS.filter((violation) => !known.has(violation))).toEqual([]);
      });

      test("un massaggio e una domanda aperti", async ({ page }) => {
        // Da tablet in su i massaggi sono card sempre aperte: resta la domanda.
        if (use.viewport.width < 768) await open(page.locator("#massaggi details").nth(1));
        await open(page.locator("details:not(#massaggi details)").first());
        expect((await scan(page)).found).toEqual([]);
      });
    });
  }

  test.describe(`accessibilità · ${colorScheme} · stati del telefono`, () => {
    test.use({ colorScheme });

    test("menu aperto", async ({ page }) => {
      await page.goto("/");
      await page.locator("header button[aria-controls='mobile-nav']").click();
      await expect(page.locator("#mobile-nav")).toHaveCSS("opacity", "1");
      expect((await scan(page)).found).toEqual([]);
    });

    // I colori mentre si preme (#22 e #21): il testo resta leggibile anche sotto il dito.
    const PRESSED: [string, string][] = [
      ["prenota nella hero", 'main section:first-of-type a[href*="wa.me"]'],
      ["prezzo nella hero", '#top a[href="#massaggi"]'],
      ["riga di un massaggio", "#massaggi details:nth-of-type(1) summary"],
      ["riga di una domanda", "#come-funziona details:nth-of-type(1) summary"],
      ["prenota nei contatti", '#contatti [data-service] a'],
      ["torna su", '#contatti nav a[href="#top"]'],
      ["logo", "header .logo-link"],
    ];
    for (const [name, selector] of PRESSED) {
      test(`contrasto mentre si preme: ${name}`, async ({ page }) => {
        await page.goto("/");
        const target = page.locator(selector).first();
        await target.evaluate((element) => {
          element.id ||= "premuto";
          element.scrollIntoView({ block: "center", behavior: "instant" });
        });
        await target.hover();
        await page.mouse.down();
        expect(await target.evaluate((element) => element.matches(":active"))).toBe(true);
        expect((await scan(page, `#${await target.getAttribute("id")}`)).found).toEqual([]);
      });
    }

    test("contrasto mentre si preme: voce del menu", async ({ page }) => {
      await page.goto("/");
      await page.locator("header button[aria-controls='mobile-nav']").click();
      const link = page.locator("#mobile-nav nav a").first();
      await expect(page.locator("#mobile-nav")).toHaveCSS("opacity", "1");
      await link.hover();
      await page.mouse.down();
      expect((await scan(page, "#mobile-nav nav li:first-child")).found).toEqual([]);
    });
  });
}
