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
 * Le righe entrano a cascata (`data-reveal-item`, indice per gruppo) quando il
 * contenitore `<Reveal>` della sezione si rivela; i prezzi usano cifre tabellari.
 */
export function PriceList({ groups, labels }: PriceListProps) {
  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-10 xl:grid-cols-3">
      {groups.map((group) => (
        <table
          key={group.id}
          className={cn(
            "w-full border-collapse self-start",
            group.highlight && "rounded-3xl bg-background outline outline-1 outline-accent/60 [&_caption]:px-5 [&_td]:pr-5 [&_th]:pl-5",
          )}
        >
          <caption
            className={cn(
              "pb-3 text-left text-[11px] tracking-[0.22em] text-accent-ink uppercase",
              group.highlight && "pt-5",
            )}
          >
            {group.title}
          </caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{labels.name}</th>
              <th scope="col">{labels.price}</th>
            </tr>
          </thead>
          <tbody>
            {group.items.map((item, index) => (
              <tr
                key={item.id}
                data-reveal-item=""
                style={cssVars({ "--reveal-i": staggerIndex(index) })}
                className="border-t border-border first:border-t-0 md:first:border-t">
                <th scope="row" className="py-3 text-left align-baseline font-normal">
                  <span className="flex items-baseline gap-2">
                    <span>
                      {item.name}
                      {item.note ? <span className="block text-xs text-muted">{item.note}</span> : null}
                    </span>
                    <span aria-hidden className="mb-1 flex-1 border-b border-dotted border-border" />
                  </span>
                </th>
                <td className="min-h-11 py-3 pl-2 text-right align-baseline font-serif text-xl whitespace-nowrap tabular-nums">
                  {priceText(item.price, labels.priceFromShort)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}
