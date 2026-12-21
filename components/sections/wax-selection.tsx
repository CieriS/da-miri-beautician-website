"use client";

import { MessageCircle, RotateCcw } from "lucide-react";
import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { BookingButton } from "@/components/sections/booking-button";
import { isRowSelected, summarizeSelection, toggleRow, type WaxSummary } from "@/lib/cerette";
import type { WaxingContent } from "@/lib/types";
import { cn } from "@/lib/utils";

interface WaxSelection {
  /** `null` se non è stato scelto nulla. */
  summary: WaxSummary | null;
  isSelected: (id: string) => boolean;
  toggle: (id: string) => void;
  clear: () => void;
}

const WaxSelectionContext = createContext<WaxSelection | null>(null);

/**
 * Voci di ceretta scelte, condivise fra il listino (che le cambia) e la barra fissa (che mostra
 * il totale). Le regole stanno in lib/cerette.ts.
 */
export function WaxSelectionProvider({ content, children }: { content: WaxingContent; children: ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const value = useMemo<WaxSelection>(
    () => ({
      summary: summarizeSelection(content, selected),
      isSelected: (id) => isRowSelected(content.groups, selected, id),
      toggle: (id) => setSelected((current) => toggleRow(content.groups, current, id)),
      clear: () => setSelected([]),
    }),
    [content, selected],
  );
  return <WaxSelectionContext value={value}>{children}</WaxSelectionContext>;
}

export function useWaxSelection(): WaxSelection {
  const value = useContext(WaxSelectionContext);
  if (!value) throw new Error("useWaxSelection va usato dentro <WaxSelectionProvider>.");
  return value;
}

/**
 * Sotto il listino: senza selezione la CTA generica, con una selezione il riepilogo e il bottone
 * con il totale. Su smartphone quel bottone è nella barra fissa, quindi qui si nasconde.
 */
export function WaxBooking({ content }: { content: WaxingContent }) {
  const { summary, clear } = useWaxSelection();
  const root = useRef<HTMLDivElement>(null);
  const link = summary?.booking ?? content.booking;

  const onClear = () => {
    // Il pulsante sparisce: il focus passa alla CTA, che torna visibile al suo posto.
    flushSync(clear);
    root.current?.querySelector("a")?.focus({ preventScroll: true });
  };

  return (
    <div ref={root} className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
      <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-2", !summary && "sr-only")}>
        {/* Sempre nel DOM: gli screen reader annunciano solo i cambi di una regione già presente. */}
        <div aria-live="polite" aria-atomic="true" data-wax-summary="">
          {summary ? (
            <>
              <p className="font-serif text-2xl leading-tight tabular-nums">{summary.text}</p>
              {summary.packNote ? <p className="mt-1 text-sm text-accent-ink">{summary.packNote}</p> : null}
            </>
          ) : null}
        </div>
        {summary ? (
          <button
            type="button"
            onClick={onClear}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
          >
            <RotateCcw aria-hidden className="size-4 stroke-[1.75]" />
            {content.selection.labels.clear}
          </button>
        ) : null}
      </div>
      <BookingButton
        link={link}
        variant="accent"
        size="lg"
        className={cn("w-full sm:w-auto sm:self-start md:self-auto", summary && "max-md:hidden")}
        ariaLabel={`${link.label} (${content.labels.whatsappHint})`}
        icon={<MessageCircle />}
      />
    </div>
  );
}
