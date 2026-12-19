import { describe, expect, test } from "bun:test";
import disponibilita from "@/data/disponibilita.json";
import { resolveAvailability, todayInRome } from "@/lib/disponibilita";

const base = { testo: "Questa settimana: posti liberi giovedì", attiva: true, scadenza: "2026-12-27" };

describe("resolveAvailability", () => {
  test("attiva e non scaduta: mostra il testo ripulito", () => {
    expect(resolveAvailability({ ...base, testo: "  Posti liberi sabato " }, "2026-12-20")).toBe("Posti liberi sabato");
  });

  test("il giorno di scadenza è ancora incluso", () => {
    expect(resolveAvailability(base, "2026-12-27")).toBe(base.testo);
  });

  test("scaduta: nascosta dal giorno dopo, anche a cavallo d'anno", () => {
    expect(resolveAvailability(base, "2026-12-28")).toBeNull();
    expect(resolveAvailability(base, "2027-01-01")).toBeNull();
  });

  test("attiva false: nascosta anche se non scaduta", () => {
    expect(resolveAvailability({ ...base, attiva: false }, "2026-12-20")).toBeNull();
  });

  test("testo vuoto o di soli spazi: nascosta", () => {
    expect(resolveAvailability({ ...base, testo: "   " }, "2026-12-20")).toBeNull();
  });

  test("senza scadenza resta finché è attiva", () => {
    expect(resolveAvailability({ testo: "Posti liberi", attiva: true }, "2030-01-01")).toBe("Posti liberi");
  });

  test.each(["27/12/2026", "2026-13-01", "2026-02-30", "domani", ""])("scadenza non valida (%p) blocca la build", (scadenza) => {
    expect(() => resolveAvailability({ ...base, scadenza }, "2026-12-20")).toThrow(/AAAA-MM-GG/);
  });

  test("una scadenza sbagliata blocca la build anche se la riga è spenta", () => {
    expect(() => resolveAvailability({ ...base, attiva: false, scadenza: "27-12" }, "2026-12-20")).toThrow();
  });

  test("il file reale ha la forma giusta", () => {
    expect(() => resolveAvailability(disponibilita, "2026-12-20")).not.toThrow();
  });
});

describe("todayInRome", () => {
  test("usa il fuso di Roma, non UTC", () => {
    // 23:30 UTC del 31 dicembre = 00:30 del 1° gennaio a Roma.
    expect(todayInRome(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(todayInRome(new Date("2026-06-15T10:00:00Z"))).toBe("2026-06-15");
  });
});
