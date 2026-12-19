import { describe, expect, test } from "bun:test";
import { BOOKING_SERVICE, buildContent, rawContent, type RawContent } from "@/lib/content";

const env = { year: 2026, whatsappNumber: "393471234567", siteUrl: "https://example.test" };
const build = (raw: RawContent = rawContent) => buildContent(raw, env);
/** Copia profonda modificabile dei contenuti reali. */
const clone = (): RawContent => structuredClone(rawContent);
const messageOf = (href: string) => new URL(href).searchParams.get("text");

/** Parole che rivelerebbero la posizione dello studio. */
const LOCATION_WORDS = /\b(zona|città|citta|piazza|mappa|posizione|indirizzo:)\b/i;
/** Toponimi stradali ("Via Roma", "Corso Italia"): maiuscola + nome proprio, per non colpire "via vai". */
const STREET = /\b(Via|Viale|Piazza|Corso|Largo) [A-Z]/;

describe("contenuti reali", () => {
  const content = build();

  test("si costruiscono senza errori e senza segnaposto residui", () => {
    // `labels` contiene i modelli (es. "Prenota {service}") usati dai componenti: esclusi.
    const visible = JSON.stringify({ ...content, site: undefined }, (key, value) => (key === "labels" ? undefined : value));
    expect(visible.match(/\{\w+\}/)).toBeNull();
  });

  test("l'ambiente ha la precedenza su site.json", () => {
    expect(content.site.url).toBe(env.siteUrl);
    expect(content.navigation.booking.href.startsWith("https://wa.me/393471234567?")).toBe(true);
  });

  test("nessun dato di posizione nei testi", () => {
    const { site, ...sections } = content;
    expect(site).not.toHaveProperty("location");
    // Le immagini (alt) restano fuori: si sostituiscono a parte.
    const { hero, benefits, ...rest } = sections;
    const texts = JSON.stringify({ ...rest, hero: { ...hero, image: null, portrait: null }, benefits: { ...benefits, image: null } });
    expect(texts.match(LOCATION_WORDS)).toBeNull();
    expect(texts.match(STREET)).toBeNull();
  });

  test("nessun riferimento al vecchio mestiere", () => {
    const { hero, benefits, ...rest } = content;
    const texts = JSON.stringify({ ...rest, hero: { ...hero, image: null, portrait: null }, benefits: { ...benefits, image: null } });
    expect(texts.match(/unghi|manicure|smalto|nail|gel\b|onicotecnica/i)).toBeNull();
  });

  test("massaggi: ogni durata ha un prezzo e un link con il nome del trattamento", () => {
    expect(content.massages.items.length).toBeGreaterThan(0);
    for (const massage of content.massages.items) {
      expect(massage.variants.length).toBeGreaterThan(0);
      expect(massage.booking.service).toBe(massage.id);
      expect(messageOf(massage.booking.href)).toContain(massage.name);
    }
  });

  test("cerette: listino uomo presente e un'unica CTA ceretta", () => {
    expect(content.waxing.groups.map((group) => group.id)).toContain("uomo");
    expect(content.waxing.booking.service).toBe(BOOKING_SERVICE.waxing);
    expect(messageOf(content.waxing.booking.href)).toContain("ceretta");
  });

  test("prezzi fissi salvo le voci variabili dichiarate", () => {
    const fromItems = content.waxing.groups.flatMap((group) => group.items).filter((item) => item.price.isFrom);
    expect(fromItems.map((item) => item.id)).toEqual(["uomo-gambe"]);
  });

  test("link generici e di consiglio con il loro data-service", () => {
    expect(content.navigation.booking.service).toBe(BOOKING_SERVICE.general);
    expect(content.contact.booking.service).toBe(BOOKING_SERVICE.general);
    expect(content.massages.advice.service).toBe(BOOKING_SERVICE.advice);
    expect(messageOf(content.massages.advice.href)).toMatch(/consiglio/);
  });

  test("recensioni tenute, miste e legate ai nuovi trattamenti", () => {
    expect(content.testimonials.items.length).toBeGreaterThanOrEqual(4);
    expect(content.testimonials.items.length).toBeLessThanOrEqual(6);
    for (const review of content.testimonials.items) {
      expect(review.treatment).toMatch(/massaggio|ceretta/i);
    }
  });

  test("offerte per lo schema: una per durata di massaggio e una per voce di ceretta", () => {
    const variants = content.massages.items.reduce((sum, item) => sum + item.variants.length, 0);
    const wax = content.waxing.groups.reduce((sum, group) => sum + group.items.length, 0);
    expect(content.offers).toHaveLength(variants + wax);
  });
});

describe("casi limite dei dati", () => {
  test("massaggio senza durate", () => {
    const raw = clone();
    raw.listino.massaggi[0].variants = [];
    expect(() => build(raw)).toThrow(/almeno una durata/);
  });

  test("voce di ceretta con price e priceFrom", () => {
    const raw = clone();
    raw.listino.cerette[0].items[0] = { id: "x", name: "X", price: 5, priceFrom: 5 };
    expect(() => build(raw)).toThrow(/non entrambi/);
  });

  test("id di ceretta duplicato", () => {
    const raw = clone();
    const [first] = raw.listino.cerette[0].items;
    raw.listino.cerette[1].items.push({ ...first });
    expect(() => build(raw)).toThrow(/duplicato/);
  });

  test("gruppo di ceretta vuoto: nascosto", () => {
    const raw = clone();
    raw.listino.cerette[2].items = [];
    // "Scegli in 3 tocchi" rimanda ai pacchetti: lo si punta a voci ancora presenti.
    for (const choice of raw.scelta.options[3].followUp!.choices) choice.result = "ascelle";
    expect(build(raw).waxing.groups).toHaveLength(2);
  });

  test("valutazione fuori scala", () => {
    const raw = clone();
    raw.testimonials.items[0].rating = 6;
    expect(() => build(raw)).toThrow(/Valutazione non valida/);
  });

  test("immagine mancante", () => {
    const raw = clone();
    raw.hero.image = "non-esiste";
    expect(() => build(raw)).toThrow(/non-esiste/);
  });

  test("un {area} reintrodotto nei testi interrompe la build", () => {
    const raw = clone();
    raw.benefits.imageCaption.label = "Lo studio · {area}";
    expect(() => build(raw)).toThrow(/\{area\}/);
  });

  test("nessuna informazione sui pagamenti nei testi", () => {
    expect(JSON.stringify(build()).match(/pagament|contanti|\bcarta\b|bancomat|bonifico/i)).toBeNull();
  });

  test("numero WhatsApp di ambiente vuoto: si usa quello di site.json", () => {
    const content = buildContent(rawContent, { year: 2026, whatsappNumber: "" });
    expect(content.site.whatsapp.number).toBe(rawContent.site.whatsapp.number);
  });
});

describe("immagini", () => {
  test("nessuna foto o alt del vecchio mestiere", () => {
    const images = JSON.stringify(rawContent.images);
    expect(images.match(/unghi|manicure|smalto|nail|gel\b|onicotecnica/i)).toBeNull();
  });

  test("ogni immagine ha un alt descrittivo", () => {
    for (const image of Object.values(rawContent.images)) expect(image.alt.length).toBeGreaterThan(20);
  });
});
