import { describe, expect, test } from "bun:test";
import { scrollToReveal } from "@/lib/scroll";

/** Area libera fra header (80) e barra in basso (740). */
const area = { top: 80, bottom: 740 };

describe("#32 scrollToReveal", () => {
  test("già visibile: nessuno scorrimento", () => {
    expect(scrollToReveal({ top: 300, bottom: 600 }, area)).toBe(0);
    expect(scrollToReveal({ top: 80, bottom: 740 }, area)).toBe(0);
  });
  test("sotto: scorre solo quanto serve", () => {
    expect(scrollToReveal({ top: 600, bottom: 900 }, area)).toBe(160);
  });
  test("sopra: torna su", () => {
    expect(scrollToReveal({ top: -50, bottom: 200 }, area)).toBe(-130);
  });
  test("più alto dell'area: si allinea all'inizio, non si salta il titolo", () => {
    expect(scrollToReveal({ top: 600, bottom: 1600 }, area)).toBe(520);
    expect(scrollToReveal({ top: 80, bottom: 1600 }, area)).toBe(0);
  });
});
