import type { LucideIcon } from "lucide-react";

/* ═══════════════════════════ Primitive condivise ═══════════════════════════ */

/** Titolo con una parte in evidenza (corsivo serif). */
export interface RichText {
  text: string;
  accent?: string;
}

export interface LinkItem {
  label: string;
  href: string;
}

export interface ImageAsset {
  src: string;
  alt: string;
  /** `object-position` CSS per regolare il ritaglio (es. "50% 30%"). */
  position?: string;
}

export interface SectionIntro {
  index: string;
  eyebrow: string;
  title: RichText;
  description?: string;
}

export interface Fact {
  label: string;
  value: string;
}

export interface OpeningHours {
  days: string;
  time: string;
}

export interface LogoContent {
  text: string;
  accent: string;
  label: string;
}

/* ═══════════════════ Forma dei file JSON in /data (input) ═══════════════════ */

export interface SiteData {
  brand: string;
  logo: { text: string; accent: string };
  owner: string;
  role: string;
  url: string;
  locale: string;
  seo: { title: string; description: string; keywords: string[] };
  whatsapp: {
    /** Formato internazionale, solo cifre. Sovrascrivibile con NEXT_PUBLIC_WHATSAPP_NUMBER. */
    number: string;
    messages: { default: string; service: string; advice: string };
  };
  /** ISO 3166-1 alpha-2. Unico dato di posizione pubblicato (JSON-LD): niente città, zona o indirizzo. */
  countryCode: string;
  hours: OpeningHours[];
  instagramUrl: string | null;
  vatNumber: string;
  priceRange: string;
}

export interface NavigationData {
  links: LinkItem[];
  bookingLabel: string;
  mobileBookingLabel: string;
  labels: {
    home: string;
    mainNav: string;
    mobileNav: string;
    openMenu: string;
    closeMenu: string;
    themeToggle: string;
  };
}

export interface HeroData {
  eyebrow: string;
  title: RichText;
  subtitle: string;
  /** Testo del bottone WhatsApp principale. */
  bookingLabel: string;
  secondaryCta: LinkItem;
  /** Etichette dei prezzi di partenza: il prezzo si calcola dal listino. */
  priceHooks: { massages: string; waxing: string };
  facts: Fact[];
  /** Chiave in data/images.json */
  image: string;
  portrait: { image: string; caption: string };
}

export interface BenefitItemData {
  id: string;
  /** Nome registrato in lib/icons.ts */
  icon: string;
  title: string;
  highlight: string;
  description: string;
}

export interface BenefitsData {
  intro: SectionIntro;
  image: string;
  imageCaption: { label: string; note: string };
  items: BenefitItemData[];
}

/**
 * Prezzo in euro: `price` se fisso (la regola), `priceFrom` solo per le voci che
 * variano davvero. Esattamente uno dei due, verificato in lib/content.ts.
 */
export interface PriceData {
  price?: number;
  priceFrom?: number;
}

export interface MassageVariantData extends PriceData {
  duration: string;
}

export interface MassageItemData {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** Almeno una durata; la prima è quella mostrata in evidenza. */
  variants: MassageVariantData[];
  /** Massimo 3 voci brevi (~30 caratteri) per restare nella card. */
  details: string[];
}

export interface WaxItemData extends PriceData {
  id: string;
  name: string;
  note?: string;
  /** Durata indicativa, solo se confermata da Miriana. */
  duration?: string;
  /** Solo pacchetti: `id` delle voci singole contenute (almeno due). Da qui si calcola il risparmio. */
  includes?: string[];
  /** Solo voci singole: `id` delle voci più piccole che questa comprende. Non si scelgono insieme. */
  replaces?: string[];
}

export interface WaxGroupData {
  id: string;
  title: string;
  /** Durata indicativa dell'intero gruppo, solo se confermata da Miriana. */
  duration?: string;
  /** Gruppo messo in evidenza (es. pacchetti). */
  highlight?: boolean;
  items: WaxItemData[];
}

/** Testi della selezione delle voci. I prezzi e i conteggi arrivano dai segnaposto. */
export interface WaxSelectionLabels {
  hint: string;
  /** Nome di ciò che si sceglie: "parte" / "parti". */
  one: string;
  many: string;
  /** Supportano {count} e {total}. */
  summary: string;
  button: string;
  /** Inserito in `messages.service` al posto di {service}. Supporta {items} e {total}. */
  message: string;
  /** Al posto di `message` quando si applica un pacchetto. Supporta anche {packs}. */
  messageWithPack: string;
  /** Nota quando una voce ne sostituisce un'altra. Supporta {added} e {removed}. */
  swap: string;
  pack: string;
  /** Supporta {saving}. */
  saving: string;
  clear: string;
}

export interface ServicesData {
  labels: {
    priceFrom: string;
    priceFromShort: string;
    treatment: string;
    price: string;
    duration: string;
    book: string;
    /** Supporta il segnaposto {service}. */
    bookService: string;
    includes: string;
    /** Testo per screen reader sui link esterni a WhatsApp. */
    whatsappHint: string;
  };
  massages: { intro: SectionIntro };
  waxing: {
    intro: SectionIntro;
    /** Inserito in `messages.service` al posto di {service}. */
    bookingService: string;
    bookingCta: string;
    selection: WaxSelectionLabels;
  };
  footnote: string;
  adviceCta: string;
}

/** `data/listino.json`: l'unico file con voci, durate e prezzi. */
export interface ListinoData {
  massaggi: MassageItemData[];
  cerette: WaxGroupData[];
}

export interface StepData {
  id: string;
  title: string;
  text: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface StepsData {
  intro: SectionIntro;
  steps: StepData[];
  faq: { title: string; items: FaqItem[] };
}

export interface TestimonialItemData {
  id: string;
  quote: string;
  name: string;
  treatment: string;
  highlight: string;
  /** Intero da 1 a 5. */
  rating: number;
}

export interface TestimonialsData {
  intro: SectionIntro;
  ratingLabel: string;
  carouselLabel: string;
  /** Supporta {index} e {total}. */
  slideLabel: string;
  items: TestimonialItemData[];
}

export interface ContactData {
  intro: SectionIntro;
  primaryCta: string;
  hours: { title: string; headline: string };
  /** Sostituisce l'indirizzo: spiega che arriva su WhatsApp alla conferma. */
  privacy: { title: string; headline: string; text: string };
  quickContact: { title: string; text: string; cta: string };
  footer: { copyright: string; backToTop: string; instagram: string; navLabel: string };
}

export type ImagesData = Record<string, ImageAsset>;

/**
 * Risposta di secondo livello: `result` (id di un trattamento da proporre) oppure `listino`
 * (id di un gruppo di cerette, es. "donna": porta a scegliere le voci). Esattamente uno.
 */
export interface ChoiceData {
  id: string;
  label: string;
  result?: string;
  listino?: string;
}

/** `data/scelta.json`: "Scegli in 3 tocchi". `result` è l'id di un massaggio o di una ceretta del listino. */
export interface SceltaData {
  intro: { eyebrow: string; title: RichText; description: string };
  question: string;
  options: {
    id: string;
    label: string;
    hint?: string;
    /** Esattamente uno tra `result` (subito il trattamento) e `followUp` (secondo livello, es. "Per lei / Per lui"). */
    result?: string;
    followUp?: { question: string; choices: ChoiceData[] };
  }[];
  labels: {
    resultTitle: string;
    restart: string;
    /** Testo del bottone WhatsApp, supporta {service}. */
    book: string;
    whatsappHint: string;
  };
}

/** `data/disponibilita.json`: riga modificabile da Miriana, valutata al build. */
export interface AvailabilityData {
  testo: string;
  attiva: boolean;
  /** AAAA-MM-GG, giorno incluso. Dopo questa data la riga sparisce al deploy successivo. */
  scadenza?: string;
}

/* ════════════ Contenuti risolti, pronti per i componenti (output) ═══════════ */

/**
 * Link a WhatsApp con il tipo di richiesta. `service` finisce nell'attributo
 * `data-service` del link: è il punto unico letto dall'evento analytics.
 * Valori: id del massaggio, "ceretta", "consiglio", "generale".
 */
export interface BookingLink extends LinkItem {
  service: string;
}

export interface NavigationContent {
  links: LinkItem[];
  labels: NavigationData["labels"];
  logo: LogoContent;
  booking: BookingLink;
  mobileBooking: BookingLink;
}

export interface HeroContent extends Omit<HeroData, "image" | "portrait" | "bookingLabel" | "priceHooks"> {
  booking: BookingLink;
  /** Es. `{ label: "Massaggi", prefix: "da", price: "40 €", href: "#massaggi" }`. */
  priceHooks: { label: string; prefix: string; price: string; href: string }[];
  image: ImageAsset;
  portrait: { image: ImageAsset; name: string; caption: string };
}

export interface Benefit extends Omit<BenefitItemData, "icon"> {
  icon: LucideIcon;
}

export interface BenefitsContent {
  intro: SectionIntro;
  image: ImageAsset;
  imageCaption: { label: string; note: string };
  items: Benefit[];
}

export interface Price {
  value: number;
  /** true se il prezzo è "a partire da". */
  isFrom: boolean;
  /** Es. "45 €" (senza "da": il prefisso lo mette il componente, con l'etichetta giusta). */
  label: string;
}

export interface MassageVariant {
  duration: string;
  price: Price;
}

export interface Massage extends Omit<MassageItemData, "variants"> {
  variants: MassageVariant[];
  booking: BookingLink;
}

export interface WaxSaving {
  value: number;
  /** Es. "Risparmi 7 €". */
  label: string;
}

export interface WaxItem extends Omit<WaxItemData, "price" | "priceFrom" | "includes" | "replaces"> {
  price: Price;
  isPack: boolean;
  /** Vuoto per le voci singole. */
  includes: string[];
  /** Vuoto se la voce non ne comprende altre. */
  replaces: string[];
  /** `null` se non è un pacchetto o se non fa risparmiare. */
  saving: WaxSaving | null;
}

export interface WaxGroup extends Omit<WaxGroupData, "items"> {
  /** `id` della tabella nella pagina (es. "cerette-donna"), destinazione dei link. */
  anchor: string;
  highlight: boolean;
  items: WaxItem[];
}

export interface MassagesContent {
  intro: SectionIntro;
  labels: ServicesData["labels"];
  footnote: string;
  advice: BookingLink;
  items: Massage[];
}

export interface WaxingContent {
  intro: SectionIntro;
  labels: ServicesData["labels"];
  groups: WaxGroup[];
  /** CTA senza selezione. */
  booking: BookingLink;
  selection: {
    /** Modelli con segnaposto; `whatsapp` è `messages.service` di site.json. */
    labels: WaxSelectionLabels & { whatsapp: string };
    phone: string;
  };
}

/** Voce di listino per i dati strutturati. */
export interface Offer {
  name: string;
  description?: string;
  price: Price;
}

export type StepsContent = StepsData;

export interface Testimonial extends TestimonialItemData {
  ratingLabel: string;
  slideLabel: string;
}

export interface TestimonialsContent {
  intro: SectionIntro;
  carouselLabel: string;
  items: Testimonial[];
}

export interface ContactContent {
  intro: SectionIntro;
  booking: BookingLink;
  hours: { title: string; headline: string; slots: OpeningHours[] };
  privacy: ContactData["privacy"];
  quickContact: { title: string; text: string; cta: BookingLink };
  footer: {
    logo: LogoContent;
    copyright: string;
    backToTop: string;
    navLabel: string;
    instagram: LinkItem | null;
  };
}

/** Trattamento proposto dal percorso "Scegli in 3 tocchi", già con prezzo e link. */
export interface ChooserResult {
  id: string;
  name: string;
  description?: string;
  /** Es. "45 €" o "da 30 €". */
  price: string;
  duration?: string;
  booking: BookingLink;
}

/** Risposta di secondo livello: un trattamento oppure un link a una tabella del listino. */
export type ChooserChoice = { id: string; label: string } & (
  | { result: ChooserResult; href?: undefined }
  | { href: string; result?: undefined }
);

export interface ChooserOption {
  id: string;
  label: string;
  hint?: string;
  result?: ChooserResult;
  followUp?: { question: string; choices: ChooserChoice[] };
}

export interface ChooserContent {
  intro: SceltaData["intro"];
  question: string;
  labels: Omit<SceltaData["labels"], "book">;
  options: ChooserOption[];
}
