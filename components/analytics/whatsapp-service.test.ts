import { describe, expect, test } from "bun:test";
import { FALLBACK_SERVICE, isWhatsAppHref, serviceFromLink } from "./whatsapp-service";

describe("isWhatsAppHref", () => {
  test("recognises wa.me and api.whatsapp.com", () => {
    expect(isWhatsAppHref("https://wa.me/390000000000?text=ciao")).toBe(true);
    expect(isWhatsAppHref("https://api.whatsapp.com/send?phone=39000")).toBe(true);
  });
  test("ignores other hosts, look-alikes and bad values", () => {
    expect(isWhatsAppHref("https://example.test/wa.me")).toBe(false);
    expect(isWhatsAppHref("https://wa.me.example.test/")).toBe(false);
    expect(isWhatsAppHref("#contatti")).toBe(false);
    expect(isWhatsAppHref("")).toBe(false);
    expect(isWhatsAppHref(null)).toBe(false);
  });
});

describe("serviceFromLink", () => {
  const link = (service?: string) => ({ href: "https://wa.me/39000", dataset: { service } });
  test("reads data-service", () => {
    expect(serviceFromLink(link("Massaggio decontratturante"))).toBe("Massaggio decontratturante");
  });
  test("trims whitespace", () => {
    expect(serviceFromLink(link("  Ceretta gambe "))).toBe("Ceretta gambe");
  });
  test("falls back when missing or blank", () => {
    expect(serviceFromLink(link())).toBe(FALLBACK_SERVICE);
    expect(serviceFromLink(link("   "))).toBe(FALLBACK_SERVICE);
  });
  test("caps very long values", () => {
    expect(serviceFromLink(link("x".repeat(300)))).toHaveLength(255);
  });
});
