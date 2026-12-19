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
  type Node = { dataset: { service?: string }; parent?: Node };
  /** Minimal stand-in for an anchor: `closest` walks up like the DOM (self included). */
  const element = (service?: string, parent?: Node) => {
    const self: Node = { dataset: { service }, parent };
    return {
      href: "https://wa.me/39000",
      dataset: self.dataset,
      closest: () => {
        for (let node: Node | undefined = self; node; node = node.parent) {
          if (node.dataset.service !== undefined) return node;
        }
        return null;
      },
    };
  };
  const link = (service?: string) => element(service);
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
  test("reads data-service from a wrapping element", () => {
    expect(serviceFromLink(element(undefined, { dataset: { service: "ceretta" } }))).toBe("ceretta");
  });
  test("the link's own value wins over the wrapper", () => {
    expect(serviceFromLink(element("massaggio", { dataset: { service: "ceretta" } }))).toBe("massaggio");
  });
  test("caps very long values", () => {
    expect(serviceFromLink(link("x".repeat(300)))).toHaveLength(255);
  });
});
