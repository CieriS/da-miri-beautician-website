import type { ReactNode } from "react";

/**
 * Enfasi nei titoli: corsivo serif con una sottolineatura morbida a onda,
 * ripetuta su ogni riga. Si disegna quando il blocco si rivela (o all'ingresso della
 * hero); senza JavaScript è già visibile. Stili: `.stroke-accent` in app/globals.css.
 */
export function Accent({ children }: { children: ReactNode }) {
  return <em className="stroke-accent text-accent-ink italic">{children}</em>;
}
