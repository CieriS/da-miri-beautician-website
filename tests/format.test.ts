import { describe, expect, test } from "bun:test";
import { formatPrice, interpolate, priceText, resolvePrice, startingPrice } from "@/lib/format";

// Intl usa uno spazio non separabile prima di "€": normalizziamo per leggibilità.
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatPrice", () => {
  test("euro senza decimali, convenzione italiana", () => {
    expect(plain(formatPrice(45))).toBe("45 €");
    expect(plain(formatPrice(1200))).toBe("1200 €");
  });
});

describe("resolvePrice", () => {
  test("prezzo fisso", () => {
    const price = resolvePrice({ price: 25 }, "Gamba intera");
    expect(price.value).toBe(25);
    expect(price.isFrom).toBe(false);
    expect(plain(price.label)).toBe("25 €");
  });

  test("prezzo variabile", () => {
    expect(resolvePrice({ priceFrom: 30 }, "Gambe uomo").isFrom).toBe(true);
  });

  test("rifiuta price e priceFrom insieme", () => {
    expect(() => resolvePrice({ price: 10, priceFrom: 10 }, "X")).toThrow(/non entrambi/);
  });

  test("rifiuta una voce senza prezzo", () => {
    expect(() => resolvePrice({}, "X")).toThrow(/"X"/);
  });

  test.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("rifiuta il prezzo %p", (value) => {
    expect(() => resolvePrice({ price: value }, "X")).toThrow(/prezzo non valido/);
  });
});

describe("priceText", () => {
  test("aggiunge il prefisso solo ai prezzi variabili", () => {
    expect(priceText({ isFrom: false, label: "25 €" }, "da")).toBe("25 €");
    expect(priceText({ isFrom: true, label: "30 €" }, "da")).toBe("da 30 €");
  });
});

describe("interpolate", () => {
  test("sostituisce i segnaposto, anche ripetuti e numerici", () => {
    expect(interpolate("{a} e {a}, {n}", { a: "x", n: 3 })).toBe("x e x, 3");
  });

  test("un segnaposto sconosciuto interrompe la build", () => {
    expect(() => interpolate("Zona {area}", { brand: "Da Miri" })).toThrow(/\{area\}/);
  });

  test("testo senza segnaposto invariato", () => {
    expect(interpolate("Ciao", {})).toBe("Ciao");
  });
});

describe("startingPrice", () => {
  test("il più basso fra i prezzi", () => {
    expect(plain(startingPrice([45, 40, 65], "Massaggi"))).toBe("40 €");
  });

  test("un solo prezzo", () => {
    expect(plain(startingPrice([8], "Cerette"))).toBe("8 €");
  });

  test("lista vuota: la build si ferma", () => {
    expect(() => startingPrice([], "Cerette")).toThrow(/nessun prezzo/);
  });
});
