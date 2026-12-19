import { describe, expect, test } from "bun:test";
import { buildContent, rawContent } from "@/lib/content";
import { buildBeautySalonJsonLd, serializeJsonLd } from "@/lib/schema";

const { site, offers } = buildContent(rawContent, { year: 2026 });
const jsonLd = buildBeautySalonJsonLd(site, offers);

describe("buildBeautySalonJsonLd", () => {
  test("tipo BeautySalon", () => {
    expect(jsonLd["@type"]).toBe("BeautySalon");
  });

  test("indirizzo ridotto al solo paese", () => {
    expect(jsonLd.address).toEqual({ "@type": "PostalAddress", addressCountry: "IT" });
    const text = JSON.stringify(jsonLd);
    for (const key of ["addressLocality", "streetAddress", "postalCode", "addressRegion", "geo"]) {
      expect(text).not.toContain(key);
    }
  });

  test("prezzo fisso come price, variabile come minPrice", () => {
    const fixed = jsonLd.makesOffer.find((offer) => offer.itemOffered.name.includes("Gamba intera"));
    expect(fixed).toMatchObject({ price: 25, priceCurrency: "EUR" });
    const variable = jsonLd.makesOffer.find((offer) => offer.itemOffered.name.includes("Gambe intere"));
    expect(variable).toMatchObject({ priceSpecification: { minPrice: 30 } });
    expect(variable).not.toHaveProperty("price");
  });

  test("listino vuoto: nessuna offerta, niente errori", () => {
    expect(buildBeautySalonJsonLd(site, []).makesOffer).toEqual([]);
  });
});

describe("serializeJsonLd", () => {
  test("neutralizza la chiusura del tag script", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});
