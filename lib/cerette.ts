/**
 * Selezione delle voci di ceretta: pacchetti, totale e messaggio WhatsApp.
 *
 * Lo stato è solo l'elenco delle voci singole scelte: un pacchetto è un modo rapido di scegliere
 * le sue voci. Così una voce in comune fra due pacchetti si conta (e si paga) una volta sola, e
 * scegliere le voci una per una dà lo stesso prezzo del pacchetto.
 * Tutto puro: i componenti (components/sections/wax-selection.tsx) tengono lo stato e basta.
 */

import { formatPrice, interpolate, priceText } from "@/lib/format";
import type { BookingLink, Price, WaxGroup, WaxingContent, WaxItem, WaxSaving } from "@/lib/types";
import { createWhatsAppLink } from "@/lib/whatsapp";

type PricedItem = Omit<WaxItem, "saving">;

/** Due voci alternative: una comprende l'altra (`replaces` in listino.json), quindi non si sommano. */
const areAlternatives = (a: PricedItem, b: PricedItem): boolean => a.replaces.includes(b.id) || b.replaces.includes(a.id);

/** Un `replaces` che non indica un'altra voce singola del listino interrompe la build. */
export function assertReplaces(item: PricedItem, items: PricedItem[]): void {
  const fail = (reason: string) => {
    throw new Error(`[data] listino.json: "${item.name}" ${reason}`);
  };
  if (item.isPack && item.replaces.length > 0) fail('è un pacchetto: "replaces" vale solo per le voci singole.');
  for (const id of item.replaces) {
    if (id === item.id) fail(`ha se stessa ("${id}") in "replaces".`);
    const other = items.find((entry) => entry.id === id);
    if (!other) fail(`ha "${id}" in "replaces", ma non esiste nel listino delle cerette.`);
    if (other?.isPack) fail(`ha "${id}" in "replaces", ma è un pacchetto: indica una voce singola.`);
  }
}

/**
 * Risparmio di un pacchetto rispetto alle voci singole. `null` se non c'è, se la voce non è un
 * pacchetto o se il suo prezzo è variabile (non si promette un risparmio non garantito).
 * Una voce dichiarata in `includes` ma assente dal listino interrompe la build.
 */
export function resolveSaving(pack: PricedItem, items: PricedItem[], template: string): WaxSaving | null {
  if (!pack.isPack) return null;
  const fail = (reason: string) => {
    throw new Error(`[data] listino.json: il pacchetto "${pack.name}" ${reason}`);
  };

  if (pack.includes.length < 2) fail('deve contenere almeno due voci in "includes".');
  const parts = pack.includes.map((id, index) => {
    if (pack.includes.indexOf(id) !== index) fail(`contiene "${id}" più volte.`);
    const part = items.find((item) => item.id === id);
    if (!part) return fail(`contiene "${id}", che non esiste nel listino delle cerette.`) as never;
    if (part.isPack) fail(`contiene "${id}", che è un altro pacchetto: elenca le singole voci.`);
    return part;
  });

  for (const part of parts) {
    const other = parts.find((entry) => part.replaces.includes(entry.id));
    if (other) fail(`contiene "${part.id}" insieme a "${other.id}", che ne fa già parte: togline una.`);
  }

  const value = parts.reduce((sum, part) => sum + part.price.value, 0) - pack.price.value;
  if (value <= 0 || pack.price.isFrom) return null;
  return { value, label: interpolate(template, { saving: formatPrice(value) }) };
}

const allItems = (groups: WaxGroup[]): WaxItem[] => groups.flatMap((group) => group.items);

/** Voci singole rappresentate da una riga: se stessa, oppure quelle del pacchetto. */
const partsOf = (item: WaxItem): string[] => (item.isPack ? item.includes : [item.id]);

const containsAll = (selected: readonly string[], ids: string[]) => ids.every((id) => selected.includes(id));

/** Un pacchetto risulta scelto quando lo sono tutte le sue voci, comunque siano state toccate. */
export function isRowSelected(groups: WaxGroup[], selected: readonly string[], id: string): boolean {
  const item = allItems(groups).find((entry) => entry.id === id);
  return item !== undefined && containsAll(selected, partsOf(item));
}

/**
 * Tocco su una riga. Togliere un pacchetto toglie le sue voci, tranne quelle che servono a un
 * altro pacchetto ancora completo; se così non cambierebbe nulla, le toglie tutte.
 * Sceglierne una toglie le sue alternative (es. mezza gamba e gamba intera): vale l'ultimo tocco.
 */
export function toggleRow(groups: WaxGroup[], selected: readonly string[], id: string): string[] {
  const items = allItems(groups);
  const item = items.find((entry) => entry.id === id);
  if (!item) return [...selected];

  const parts = partsOf(item);
  if (!containsAll(selected, parts)) {
    const added = items.filter((entry) => parts.includes(entry.id));
    const kept = items.filter((entry) => selected.includes(entry.id) && !added.some((part) => areAlternatives(part, entry)));
    return [...new Set([...kept.map((entry) => entry.id), ...parts])];
  }
  if (!item.isPack) return selected.filter((entry) => entry !== id);

  const neededElsewhere = items
    .filter((entry) => entry.isPack && entry.id !== id && containsAll(selected, entry.includes))
    .flatMap((entry) => entry.includes);
  const removable = parts.filter((part) => !neededElsewhere.includes(part));
  const removed = removable.length > 0 ? removable : parts;
  return selected.filter((entry) => !removed.includes(entry));
}

/** Spiega l'ultimo tocco se ha sostituito delle voci ("Gamba intera al posto di Mezza gamba"), altrimenti `null`. */
export function describeSwap(waxing: WaxingContent, before: readonly string[], after: readonly string[]): string | null {
  const items = allItems(waxing.groups);
  const added = items.filter((item) => after.includes(item.id) && !before.includes(item.id));
  const removed = items.filter((item) => before.includes(item.id) && !after.includes(item.id));
  const notes = added.flatMap((item) => {
    const replaced = removed.filter((entry) => areAlternatives(item, entry)).map((entry) => entry.name);
    if (replaced.length === 0) return [];
    return interpolate(waxing.selection.labels.swap, { added: item.name, removed: replaced.join(", ") });
  });
  return notes.length > 0 ? notes.join(" · ") : null;
}

interface Quote {
  value: number;
  isFrom: boolean;
  packs: WaxItem[];
}

/** Totale più basso: per ogni pacchetto completo prova con e senza, mai due con voci in comune. */
function bestQuote(zones: WaxItem[], packs: WaxItem[]): Quote {
  const [pack, ...others] = packs;
  if (!pack) {
    return {
      value: zones.reduce((sum, zone) => sum + zone.price.value, 0),
      isFrom: zones.some((zone) => zone.price.isFrom),
      packs: [],
    };
  }
  const without = bestQuote(zones, others);
  if (!pack.includes.every((id) => zones.some((zone) => zone.id === id))) return without;

  const rest = bestQuote(zones.filter((zone) => !pack.includes.includes(zone.id)), others);
  const withPack: Quote = {
    value: rest.value + pack.price.value,
    isFrom: rest.isFrom || pack.price.isFrom,
    packs: [pack, ...rest.packs],
  };
  return withPack.value <= without.value ? withPack : without;
}

export interface WaxSummary {
  /** Voci singole scelte (un pacchetto da tre ne conta tre). */
  count: number;
  total: Price;
  /** Es. "3 parti · 40 €". */
  text: string;
  /** Es. "Prezzo pacchetto · Risparmi 7 €"; `null` se non si applica nessun pacchetto. */
  packNote: string | null;
  booking: BookingLink;
}

/** Riepilogo della selezione, `null` se è vuota: in quel caso vale `waxing.booking`. */
export function summarizeSelection(waxing: WaxingContent, selected: readonly string[]): WaxSummary | null {
  const { groups, labels, selection, booking } = waxing;
  const items = allItems(groups);
  const zones = items.filter((item) => !item.isPack && selected.includes(item.id));
  if (zones.length === 0) return null;

  const quote = bestQuote(zones, items.filter((item) => item.isPack));
  const total: Price = { value: quote.value, isFrom: quote.isFrom, label: formatPrice(quote.value) };
  const totalText = priceText(total, labels.priceFromShort);
  const texts = selection.labels;
  const count = `${zones.length} ${zones.length === 1 ? texts.one : texts.many}`;

  const saving = quote.packs.reduce((sum, pack) => sum + (pack.saving?.value ?? 0), 0);
  const packNote = [texts.pack, saving > 0 ? interpolate(texts.saving, { saving: formatPrice(saving) }) : null];

  // Il listino è nel nome del gruppo: "ascelle" esiste sia per donna sia per uomo.
  const list = groups
    .map((group) => ({ title: group.title, names: group.items.filter((item) => zones.includes(item)).map((item) => item.name) }))
    .filter(({ names }) => names.length > 0)
    .map(({ title, names }) => `${title} (${names.join(", ")})`.toLowerCase())
    .join(" + ");
  // Solo i pacchetti applicati al totale, non tutti quelli che risultano completi.
  const packs = quote.packs.map((pack) => `"${pack.name}"`).join(", ");
  const service = packs
    ? interpolate(texts.messageWithPack, { items: list, packs, total: totalText })
    : interpolate(texts.message, { items: list, total: totalText });

  return {
    count: zones.length,
    total,
    text: interpolate(texts.summary, { count, total: totalText }),
    packNote: quote.packs.length > 0 ? packNote.filter(Boolean).join(" · ") : null,
    booking: {
      label: interpolate(texts.button, { count, total: totalText }),
      // Spazi normali al posto di quelli indivisibili dei prezzi: è testo che la cliente può modificare.
      href: createWhatsAppLink(selection.phone, interpolate(texts.whatsapp, { service }).replace(/\u00a0/g, " ")),
      service: booking.service,
    },
  };
}
