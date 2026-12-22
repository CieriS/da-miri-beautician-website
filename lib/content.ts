/**
 * Livello di accesso ai contenuti.
 *
 * Legge i JSON in `/data`, ne verifica la forma e produce oggetti pronti per i
 * componenti: riferimenti a immagini e icone risolti, link WhatsApp, prezzi
 * validati e formattati, segnaposto `{chiave}` sostituiti. I componenti non
 * importano mai direttamente i JSON: per passare a un CMS basta riscrivere questo file.
 *
 * `buildContent` è puro (dati + ambiente in ingresso): i test lo chiamano con dati
 * modificati per verificare i casi limite.
 */

import benefitsJson from "@/data/benefits.json";
import contactJson from "@/data/contact.json";
import disponibilitaJson from "@/data/disponibilita.json";
import heroJson from "@/data/hero.json";
import imagesJson from "@/data/images.json";
import listinoJson from "@/data/listino.json";
import navigationJson from "@/data/navigation.json";
import sceltaJson from "@/data/scelta.json";
import servicesJson from "@/data/services.json";
import siteJson from "@/data/site.json";
import stepsJson from "@/data/steps.json";
import testimonialsJson from "@/data/testimonials.json";
import { assertReplaces, resolveSaving, summarizeSelection } from "@/lib/cerette";
import { resolveAvailability, todayInRome } from "@/lib/disponibilita";
import { interpolate, resolvePrice, startingPrice } from "@/lib/format";
import { resolveIcon } from "@/lib/icons";
import { resolveChooser } from "@/lib/scelta";
import type {
  AvailabilityData,
  BenefitsContent,
  BenefitsData,
  BookingLink,
  ContactContent,
  ContactData,
  HeroContent,
  HeroData,
  ImageAsset,
  ImagesData,
  ListinoData,
  LogoContent,
  MassagesContent,
  NavigationContent,
  NavigationData,
  Offer,
  SceltaData,
  ServicesData,
  SiteData,
  StepsContent,
  StepsData,
  TestimonialsContent,
  TestimonialsData,
  WaxingContent,
} from "@/lib/types";
import { createWhatsAppLink } from "@/lib/whatsapp";

export interface RawContent {
  site: SiteData;
  navigation: NavigationData;
  hero: HeroData;
  benefits: BenefitsData;
  services: ServicesData;
  listino: ListinoData;
  steps: StepsData;
  testimonials: TestimonialsData;
  contact: ContactData;
  images: ImagesData;
  scelta: SceltaData;
  disponibilita: AvailabilityData;
}

export interface ContentEnv {
  siteUrl?: string;
  whatsappNumber?: string;
  year: number;
  /** Oggi in AAAA-MM-GG (fuso dello studio); di default la data del build. */
  today?: string;
}

/* Le annotazioni di tipo fanno fallire `tsc` e `next build` se un JSON non rispetta lo schema. */
export const rawContent: RawContent = {
  site: siteJson,
  navigation: navigationJson,
  hero: heroJson,
  benefits: benefitsJson,
  services: servicesJson,
  listino: listinoJson,
  steps: stepsJson,
  testimonials: testimonialsJson,
  contact: contactJson,
  images: imagesJson,
  scelta: sceltaJson,
  disponibilita: disponibilitaJson,
};

/** Valori di `data-service` per i link che non riguardano un trattamento preciso. */
export const BOOKING_SERVICE = { general: "generale", advice: "consiglio", waxing: "ceretta" } as const;

function assertRating(rating: number, owner: string): number {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new Error(`[data] Valutazione non valida (${rating}) per "${owner}": usa un intero da 1 a 5.`);
  }
  return rating;
}

function assertUniqueIds(ids: string[], where: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`[data] id "${id}" duplicato in ${where}.`);
    seen.add(id);
  }
}

export function buildContent(raw: RawContent, env: ContentEnv) {
  const site: SiteData = {
    ...raw.site,
    url: env.siteUrl || raw.site.url,
    whatsapp: { ...raw.site.whatsapp, number: env.whatsappNumber || raw.site.whatsapp.number },
  };

  /** Valori disponibili come segnaposto nei testi generici. Nessun dato di posizione, per scelta. */
  const siteValues = {
    brand: site.brand,
    owner: site.owner,
    vatNumber: site.vatNumber,
    year: env.year,
  };

  const resolveImage = (key: string): ImageAsset => {
    const image = raw.images[key];
    if (!image) throw new Error(`[data] Immagine "${key}" non trovata in data/images.json.`);
    return image;
  };

  const { messages } = site.whatsapp;
  const booking = (label: string, message: string, service: string): BookingLink => ({
    label,
    href: createWhatsAppLink(site.whatsapp.number, message),
    service,
  });
  const generalBooking = (label: string) => booking(label, messages.default, BOOKING_SERVICE.general);

  const logo: LogoContent = {
    ...site.logo,
    label: interpolate(raw.navigation.labels.home, siteValues),
  };

  const navigation: NavigationContent = {
    links: raw.navigation.links,
    labels: raw.navigation.labels,
    logo,
    booking: generalBooking(raw.navigation.bookingLabel),
    mobileBooking: generalBooking(raw.navigation.mobileBookingLabel),
  };

  const benefits: BenefitsContent = {
    intro: raw.benefits.intro,
    image: resolveImage(raw.benefits.image),
    imageCaption: {
      label: interpolate(raw.benefits.imageCaption.label, siteValues),
      note: raw.benefits.imageCaption.note,
    },
    items: raw.benefits.items.map((item) => ({ ...item, icon: resolveIcon(item.icon) })),
  };

  const { labels } = raw.services;
  const serviceMessage = (service: string) => interpolate(messages.service, { service });

  assertUniqueIds(raw.listino.massaggi.map((item) => item.id), "massaggi");
  const massages: MassagesContent = {
    intro: raw.services.massages.intro,
    labels,
    footnote: raw.services.footnote,
    advice: booking(raw.services.adviceCta, messages.advice, BOOKING_SERVICE.advice),
    items: raw.listino.massaggi.map((item) => {
      if (item.variants.length === 0) {
        throw new Error(`[data] "${item.name}": serve almeno una durata in "variants".`);
      }
      return {
        ...item,
        variants: item.variants.map((variant) => ({
          duration: variant.duration,
          price: resolvePrice(variant, `${item.name} ${variant.duration}`),
        })),
        booking: booking(
          interpolate(labels.bookService, { service: item.name }),
          serviceMessage(item.name),
          item.id,
        ),
      };
    }),
  };

  assertUniqueIds(
    raw.listino.cerette.flatMap((group) => group.items.map((item) => item.id)),
    "cerette",
  );
  const waxGroups = raw.listino.cerette
    .filter((group) => group.items.length > 0)
    .map(({ items, highlight, ...group }) => ({
      ...group,
      anchor: `cerette-${group.id}`,
      highlight: highlight ?? false,
      items: items.map(({ price, priceFrom, includes, replaces, ...item }) => ({
        ...item,
        price: resolvePrice({ price, priceFrom }, item.name),
        isPack: includes !== undefined,
        includes: includes ?? [],
        replaces: replaces ?? [],
      })),
    }));
  const waxItems = waxGroups.flatMap((group) => group.items);
  waxItems.forEach((item) => assertReplaces(item, waxItems));
  const { selection } = raw.services.waxing;
  const waxing: WaxingContent = {
    intro: raw.services.waxing.intro,
    labels,
    groups: waxGroups.map((group) => ({
      ...group,
      items: group.items.map((item) => ({ ...item, saving: resolveSaving(item, waxItems, selection.saving) })),
    })),
    booking: booking(
      raw.services.waxing.bookingCta,
      serviceMessage(raw.services.waxing.bookingService),
      BOOKING_SERVICE.waxing,
    ),
    selection: { labels: { ...selection, whatsapp: messages.service }, phone: site.whatsapp.number },
  };
  // I testi della selezione si compongono nel browser: provarli qui ferma la build se c'è un refuso.
  interpolate(selection.saving, { saving: "" });
  interpolate(selection.swap, { added: "", removed: "" });
  interpolate(selection.message, { items: "", total: "" });
  interpolate(selection.messageWithPack, { items: "", packs: "", total: "" });
  summarizeSelection(waxing, waxItems.map((item) => item.id));

  const { bookingLabel, priceHooks, ...heroData } = raw.hero;
  const hero: HeroContent = {
    ...heroData,
    booking: generalBooking(bookingLabel),
    priceHooks: [
      {
        label: priceHooks.massages,
        href: "#massaggi",
        prefix: labels.priceFromShort,
        price: startingPrice(
          massages.items.flatMap((item) => item.variants.map((variant) => variant.price.value)),
          priceHooks.massages,
        ),
      },
      {
        label: priceHooks.waxing,
        href: "#cerette",
        prefix: labels.priceFromShort,
        price: startingPrice(
          waxing.groups.flatMap((group) => group.items.map((item) => item.price.value)),
          priceHooks.waxing,
        ),
      },
    ],
    image: resolveImage(raw.hero.image),
    portrait: {
      image: resolveImage(raw.hero.portrait.image),
      name: site.owner,
      caption: interpolate(raw.hero.portrait.caption, siteValues),
    },
  };

  /** Listino piatto per i dati strutturati: ogni durata e ogni zona è un'offerta. */
  const offers: Offer[] = [
    ...massages.items.flatMap((massage) =>
      massage.variants.map((variant) => ({
        name: `${massage.name} (${variant.duration})`,
        description: massage.description,
        price: variant.price,
      })),
    ),
    ...waxing.groups.flatMap((group) =>
      group.items.map((item) => ({ name: `Ceretta ${group.title.toLowerCase()}: ${item.name}`, price: item.price })),
    ),
  ];

  const steps: StepsContent = raw.steps;

  const testimonials: TestimonialsContent = {
    intro: raw.testimonials.intro,
    carouselLabel: raw.testimonials.carouselLabel,
    items: raw.testimonials.items.map((item, index, all) => ({
      ...item,
      rating: assertRating(item.rating, item.name),
      ratingLabel: interpolate(raw.testimonials.ratingLabel, { rating: item.rating }),
      slideLabel: interpolate(raw.testimonials.slideLabel, { index: index + 1, total: all.length }),
    })),
  };

  const contact: ContactContent = {
    intro: raw.contact.intro,
    booking: generalBooking(raw.contact.primaryCta),
    hours: { ...raw.contact.hours, slots: site.hours },
    privacy: raw.contact.privacy,
    quickContact: {
      title: raw.contact.quickContact.title,
      text: raw.contact.quickContact.text,
      cta: generalBooking(raw.contact.quickContact.cta),
    },
    footer: {
      logo,
      copyright: interpolate(raw.contact.footer.copyright, siteValues),
      backToTop: raw.contact.footer.backToTop,
      navLabel: raw.contact.footer.navLabel,
      instagram: site.instagramUrl
        ? { label: raw.contact.footer.instagram, href: site.instagramUrl }
        : null,
    },
  };

  const chooser = resolveChooser(raw.scelta, {
    massages,
    waxing,
    bookService: (label, serviceName, service) => booking(label, serviceMessage(serviceName), service),
    waxingService: BOOKING_SERVICE.waxing,
  });

  /** `null` se nascosta o scaduta: la pagina non mostra nulla. */
  const availability = resolveAvailability(raw.disponibilita, env.today ?? todayInRome());

  return { site, navigation, hero, benefits, massages, waxing, offers, steps, testimonials, contact, chooser, availability };
}

export const {
  site,
  navigation,
  hero,
  benefits,
  massages,
  waxing,
  offers,
  steps,
  testimonials,
  contact,
  chooser,
  availability,
} =
  buildContent(rawContent, {
    siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    year: new Date().getFullYear(),
    // Solo per i test e2e della riga scaduta: simula un altro giorno di build.
    today: process.env.DISPONIBILITA_OGGI || undefined,
  });
