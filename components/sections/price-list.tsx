"use client";

import { Check } from "lucide-react";
import { useWaxSelection } from "@/components/sections/wax-selection";
import { priceText } from "@/lib/format";
import type { WaxGroup } from "@/lib/types";
import { staggerIndex } from "@/lib/motion";
import { cn, cssVars } from "@/lib/utils";

interface PriceListProps {
  groups: WaxGroup[];
  /** Etichette di colonna (lette solo dagli screen reader) e prefisso "da". */
  labels: { name: string; price: string; priceFromShort: string };
}

/**
 * Listino compatto: una `<table>` per gruppo, con `<caption>` e intestazioni
 * di riga, così lo screen reader legge nome e prezzo insieme. I puntini di
 * guida sono decorativi (`aria-hidden`), righe alte almeno 44px.
 * Ogni riga si sceglie con un tocco in qualunque punto: tastiera e screen reader usano il
 * pulsante nel nome (`aria-pressed`, descritto da gruppo e prezzo), il cui clic risale alla riga.
 * Senza JavaScript resta un normale listino da leggere.
 * Le righe entrano a cascata (`data-reveal-item`, indice per gruppo) quando il
 * contenitore `<Reveal>` della sezione si rivela; i prezzi usano cifre tabellari.
 */
export function PriceList({ groups, labels }: PriceListProps) {
  const { isSelected, toggle } = useWaxSelection();

  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-10 xl:grid-cols-3">
      {groups.map((group) => (
        <table
          key={group.id}
          id={group.anchor}
          // Destinazione dei link "Per lei / Per lui": il focus arriva qui insieme allo scroll.
          tabIndex={-1}
          className={cn(
            // Il focus sulla tabella serve a tastiera e screen reader: la cornice spetta alle righe.
            "w-full border-collapse self-start",
            !group.highlight && "focus-visible:outline-none",
            group.highlight && "rounded-3xl bg-background outline outline-1 outline-accent/60 [&_caption]:px-5 [&_td]:pr-5 [&_th]:pl-5",
          )}
        >
          <caption
            id={`${group.anchor}-titolo`}
            className={cn(
              "pb-3 text-left text-[11px] tracking-[0.22em] text-accent-ink uppercase",
              group.highlight && "pt-5",
            )}
          >
            {group.title}
            {group.duration ? <span className="tracking-normal text-muted normal-case"> · {group.duration}</span> : null}
          </caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{labels.name}</th>
              <th scope="col">{labels.price}</th>
            </tr>
          </thead>
          <tbody>
            {group.items.map((item, index) => {
              const selected = isSelected(item.id);
              const priceId = `prezzo-${item.id}`;
              const details = [item.note, item.duration].filter(Boolean).join(" · ");
              return (
              <tr
                key={item.id}
                data-reveal-item=""
                style={cssVars({ "--reveal-i": staggerIndex(index) })}
                onClick={() => toggle(item.id)}
                className="cursor-pointer border-t border-border first:border-t-0 md:first:border-t">
                <th scope="row" className="text-left align-baseline font-normal">
                  <button
                    type="button"
                    aria-pressed={selected}
                    aria-describedby={`${group.anchor}-titolo ${priceId}`}
                    className="press press-soft flex min-h-12 w-full cursor-pointer items-baseline gap-2 py-3 text-left"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "mr-1 inline-flex size-5 noscript:hidden shrink-0 translate-y-0.5 items-center justify-center rounded-full border transition-colors duration-300 ease-soft",
                        selected ? "border-foreground bg-foreground text-background" : "border-foreground/50",
                      )}
                    >
                      <Check className={cn("size-3 stroke-3", !selected && "invisible")} />
                    </span>
                    <span className="min-w-0">
                      {item.name}
                      {details ? <span className="block text-xs text-muted">{details}</span> : null}
                      {item.saving ? <span className="block text-xs text-accent-ink">{item.saving.label}</span> : null}
                    </span>
                    <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-border" />
                  </button>
                </th>
                <td id={priceId} className="py-3 pl-2 text-right align-baseline font-serif text-xl whitespace-nowrap tabular-nums">
                  {priceText(item.price, labels.priceFromShort)}
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      ))}
    </div>
  );
}
