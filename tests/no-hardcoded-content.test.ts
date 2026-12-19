import { describe, expect, test } from "bun:test";
import { Glob } from "bun";

/**
 * Prezzi, durate e contatti si cambiano solo in `data/*.json`: un valore scritto
 * nei componenti o nella pagina sfuggirebbe a chi aggiorna il listino.
 */
const PRICE = /\d+\s*(€|euro\b)|€\s*\d+/i;
const DURATION = /\d+\s*(min\b|minuti)/i;
const CONTACT = /wa\.me\/\d|instagram\.com\/\w|\+39\s?\d/i;

const files = [...new Glob("{components,app}/**/*.{ts,tsx}").scanSync(".")];

describe("nessun contenuto modificabile nel codice", () => {
  test("ci sono file da controllare", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  test.each(files)("%s", async (file) => {
    const source = await Bun.file(file).text();
    const lines = source.split("\n").filter((line) => PRICE.test(line) || DURATION.test(line) || CONTACT.test(line));
    expect(lines).toEqual([]);
  });
});
