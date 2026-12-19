/**
 * Riga "disponibilità della settimana" (`data/disponibilita.json`).
 *
 * Si valuta al build: il sito è statico, quindi la riga scaduta sparisce solo con
 * un nuovo deploy. Nessun conto alla rovescia: o c'è un testo vero, o niente.
 */

import type { AvailabilityData } from "@/lib/types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Data di oggi (AAAA-MM-GG) nel fuso dello studio, per non sbagliare giorno intorno alla mezzanotte. */
export function todayInRome(now: Date = new Date()): string {
  // `en-CA` formatta già come AAAA-MM-GG.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(now);
}

function assertIsoDate(value: string, field: string): void {
  const valid = ISO_DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
  if (!valid) {
    throw new Error(`[data] disponibilita.json: "${field}" non valida ("${value}"), usa il formato AAAA-MM-GG (es. 2026-12-27).`);
  }
}

/**
 * Testo da mostrare oppure `null`: nascosta se `attiva` è false, se il testo è vuoto
 * o se `scadenza` è passata. Il giorno di scadenza è ancora incluso.
 */
export function resolveAvailability(data: AvailabilityData, today: string): string | null {
  assertIsoDate(today, "oggi");
  if (data.scadenza !== undefined) assertIsoDate(data.scadenza, "scadenza");
  const text = data.testo.trim();
  if (!data.attiva || text === "") return null;
  if (data.scadenza !== undefined && today > data.scadenza) return null;
  return text;
}
