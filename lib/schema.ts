import type { Offer, SiteData } from "@/lib/types";

/**
 * Dati strutturati schema.org (`BeautySalon`).
 * Per scelta lo studio non pubblica la posizione: niente città, zona né via,
 * solo il paese (`addressCountry`), che non identifica il luogo.
 */
export function buildBeautySalonJsonLd(site: SiteData, offers: Offer[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: site.brand,
    description: site.seo.description,
    url: site.url,
    founder: { "@type": "Person", name: site.owner, jobTitle: site.role },
    address: { "@type": "PostalAddress", addressCountry: site.countryCode },
    priceRange: site.priceRange,
    makesOffer: offers.map((offer) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: offer.name,
        ...(offer.description ? { description: offer.description } : {}),
      },
      priceCurrency: "EUR",
      ...(offer.price.isFrom
        ? {
            priceSpecification: {
              "@type": "PriceSpecification",
              minPrice: offer.price.value,
              priceCurrency: "EUR",
            },
          }
        : { price: offer.price.value }),
    })),
  };
}

/** Serializza JSON-LD evitando la chiusura prematura del tag <script>. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
