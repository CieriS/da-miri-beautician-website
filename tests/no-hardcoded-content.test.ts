import { describe, expect, test } from "bun:test";
import { Glob } from "bun";

/**
 * Prezzi, durate e contatti si cambiano solo in `data/*.json`: un valore scritto
 * nei componenti o nella pagina sfuggirebbe a chi aggiorna il listino.
 */
const PRICE = /\d+\s*(€|euro\b)|€\s*\d+/i;
const DURATION = /\d+\s*(min(?![\w-])|minuti)/i;
const CONTACT = /wa\.me\/\d|instagram\.com\/\w|\+39\s?\d/i;

/* I file di test contengono link e valori di esempio per definizione: non sono contenuti del sito. */
const files = [...new Glob("{components,app}/**/*.{ts,tsx}").scanSync(".")].filter(
  (file) => !/\.test\.tsx?$/.test(file),
);

describe("nessun contenuto modificabile nel codice", () => {
  test("ci sono file da controllare", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  test("le classi Tailwind con min- non sono durate", () => {
    expect(DURATION.test('sm: "h-11 min-w-11 gap-2"')).toBe(false);
    expect(DURATION.test("min-h-11")).toBe(false);
    expect(DURATION.test("50 min")).toBe(true);
    expect(DURATION.test("durata: 50min.")).toBe(true);
    expect(DURATION.test("80 minuti")).toBe(true);
  });

  test.each(files)("%s", async (file) => {
    const source = await Bun.file(file).text();
    const lines = source.split("\n").filter((line) => PRICE.test(line) || DURATION.test(line) || CONTACT.test(line));
    expect(lines).toEqual([]);
  });
});
