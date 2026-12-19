import { describe, expect, test } from "bun:test";
import { BOOKING_SERVICE, buildContent, rawContent, type RawContent } from "@/lib/content";

const env = { year: 2026, whatsappNumber: "393471234567", siteUrl: "https://example.test" };
const clone = (): RawContent => structuredClone(rawContent);
const plain = (text: string) => text.replace(/\s/g, " ");

describe("hero", () => {
  test("prezzi di partenza letti dal listino, non scritti a mano", () => {
    const raw = clone();
    raw.listino.massaggi[0].variants[0] = { duration: "50 minuti", price: 33 };
    const { hero } = buildContent(raw, env);
    const [massages, waxing] = hero.priceHooks;
    expect(plain(massages.price)).toBe("33 €");

    const lowestWax = Math.min(
      ...raw.listino.cerette.flatMap((group) => group.items.map((item) => item.price ?? item.priceFrom ?? Infinity)),
    );
    expect(plain(waxing.price)).toBe(`${lowestWax} €`);
  });

  test("le etichette dei prezzi vengono da hero.json", () => {
    const { hero } = buildContent(rawContent, env);
    expect(hero.priceHooks.map((hook) => hook.label)).toEqual([
      rawContent.hero.priceHooks.massages,
      rawContent.hero.priceHooks.waxing,
    ]);
  });

  test("CTA principale: WhatsApp con messaggio generale e data-service", () => {
    const { hero } = buildContent(rawContent, env);
    expect(hero.booking.href.startsWith("https://wa.me/393471234567?text=")).toBe(true);
    expect(hero.booking.service).toBe(BOOKING_SERVICE.general);
    expect(hero.booking.label).toBe(rawContent.hero.bookingLabel);
  });

  test("gruppi di cerette vuoti non contano per il prezzo di partenza", () => {
    const raw = clone();
    raw.listino.cerette.push({ id: "vuoto", title: "Vuoto", items: [] });
    expect(() => buildContent(raw, env)).not.toThrow();
  });
});
