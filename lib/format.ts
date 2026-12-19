const priceFormatter = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** Formatta un prezzo in euro secondo la convenzione italiana (es. "30 €"). */
export function formatPrice(value: number): string {
  return priceFormatter.format(value);
}

/**
 * Sostituisce i segnaposto `{chiave}` di un testo.
 * Un segnaposto senza valore interrompe la build, così un refuso nei JSON non arriva online.
 */
export function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) => {
    if (!(key in values)) {
      throw new Error(
        `[data] Segnaposto ${placeholder} non supportato in "${template}". Disponibili: ${Object.keys(values).join(", ")}.`,
      );
    }
    return String(values[key]);
  });
}

/**
 * Valida e formatta il prezzo di una voce di listino.
 * Prezzi fissi per scelta (il sito deve togliere il dubbio "quanto spendo?"):
 * `priceFrom` solo per voci variabili, mai insieme a `price`.
 */
export function resolvePrice(
  data: { price?: number; priceFrom?: number },
  owner: string,
): { value: number; isFrom: boolean; label: string } {
  const hasPrice = data.price !== undefined;
  const hasFrom = data.priceFrom !== undefined;
  if (hasPrice === hasFrom) {
    throw new Error(`[data] "${owner}": indica "price" (fisso) oppure "priceFrom" (variabile), non entrambi né nessuno.`);
  }
  const value = (hasPrice ? data.price : data.priceFrom) as number;
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`[data] "${owner}": prezzo non valido (${value}), usa un numero maggiore di zero.`);
  }
  return { value, isFrom: hasFrom, label: formatPrice(value) };
}

/** Testo del prezzo da mostrare: "45 €" o, per i prezzi variabili, "da 30 €". */
export function priceText(price: { isFrom: boolean; label: string }, fromShort: string): string {
  return price.isFrom ? `${fromShort} ${price.label}` : price.label;
}

/**
 * Prezzo di partenza di una categoria ("Massaggi da 40 €"): il più basso del listino,
 * così il gancio della hero non va mai aggiornato a mano.
 */
export function startingPrice(values: number[], owner: string): string {
  if (values.length === 0) {
    throw new Error(`[data] "${owner}": nessun prezzo nel listino per calcolare il prezzo di partenza.`);
  }
  return formatPrice(Math.min(...values));
}
