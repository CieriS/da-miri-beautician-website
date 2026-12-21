"use client";

import { ArrowDown, MessageCircle, RotateCcw } from "lucide-react";
import { useEffect, useReducer, useRef } from "react";
import { BookingButton } from "@/components/sections/booking-button";
import { chooserReducer, chooserView, initialChooserState } from "@/lib/scelta";
import { scrollToReveal } from "@/lib/scroll";
import type { ChooserContent } from "@/lib/types";
import { cn } from "@/lib/utils";

const choiceClasses =
  "press flex min-h-14 w-full flex-col items-start justify-center rounded-2xl border px-4 py-3 text-left transition-colors duration-300 ease-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink";

function choiceState(pressed: boolean) {
  return pressed
    ? "border-foreground bg-foreground text-background"
    : // Bordo almeno 3:1 sullo sfondo in entrambi i temi (WCAG 1.4.11): si deve capire che si tocca.
      "border-foreground/50 bg-background text-foreground hover:border-foreground";
}

/** Porta `node` nella parte di schermo libera da header e barra, solo se non ci sta già. */
function reveal(node: HTMLElement) {
  const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  // Conta anche se è ancora nascosta: può comparire proprio per effetto di questo scorrimento.
  const bar = document.querySelector<HTMLElement>("[data-mobile-booking-bar]")?.offsetHeight ?? 0;
  const top = scrollToReveal(node.getBoundingClientRect(), { top: header, bottom: window.innerHeight - bar - 8 });
  if (top === 0) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollBy({ top, behavior: reduced ? "instant" : "smooth" });
}

/**
 * Percorso "Scegli in 3 tocchi": pulsanti con `aria-pressed`, risultato annunciato
 * da una regione `aria-live`. Ciò che compare dopo un tocco (seconda domanda o risultato) si
 * porta in vista solo se è fuori dallo schermo. "Per lei / Per lui" sono link al listino giusto.
 * "Ricomincia" riporta il focus alla prima domanda.
 */
export function Chooser({ content }: { content: ChooserContent }) {
  const [state, dispatch] = useReducer(
    (current: typeof initialChooserState, action: Parameters<typeof chooserReducer>[2]) =>
      chooserReducer(content, current, action),
    initialChooserState,
  );
  const view = chooserView(content, state);
  const firstGroup = useRef<HTMLDivElement>(null);
  const followUp = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shown = result.current ?? followUp.current;
    if (shown) reveal(shown);
  }, [state]);

  const restart = () => {
    dispatch({ type: "restart" });
    firstGroup.current?.querySelector("button")?.focus();
  };

  return (
    <div className="grid gap-6">
      <div role="group" aria-labelledby="chooser-question" ref={firstGroup}>
        <p id="chooser-question" className="font-serif text-xl sm:text-2xl">
          {content.question}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
          {content.options.map((option) => {
            const pressed = state.optionId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => dispatch({ type: "option", id: option.id })}
                className={cn(choiceClasses, choiceState(pressed))}
              >
                <span className="text-[15px] font-medium leading-tight">{option.label}</span>
                {option.hint ? (
                  <span className={cn("mt-1 text-xs leading-snug", pressed ? "text-background/75" : "text-muted")}>
                    {option.hint}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {view.followUp ? (
        <div role="group" aria-labelledby="chooser-follow-up" ref={followUp}>
          <p id="chooser-follow-up" className="font-serif text-lg sm:text-xl">
            {view.followUp.question}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
            {view.followUp.choices.map((choice) => {
              if (choice.href) {
                return (
                  <a
                    key={choice.id}
                    href={choice.href}
                    className={cn(choiceClasses, "items-center text-center", choiceState(false))}
                  >
                    <span className="inline-flex items-center gap-2 text-[15px] font-medium">
                      {choice.label}
                      <ArrowDown aria-hidden className="size-4 stroke-[1.75]" />
                    </span>
                  </a>
                );
              }
              const pressed = state.choiceId === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => dispatch({ type: "choice", id: choice.id })}
                  className={cn(choiceClasses, "items-center text-center", choiceState(pressed))}
                >
                  <span className="text-[15px] font-medium">{choice.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Sempre nel DOM: gli screen reader annunciano solo i cambi di una regione già presente. */}
      <div aria-live="polite" aria-atomic="true">
        {view.result ? (
          <div data-chooser-result ref={result} className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <p className="text-[11px] font-medium tracking-[0.28em] text-accent-ink uppercase">
              {content.labels.resultTitle}
            </p>
            <p className="mt-3 font-serif text-2xl leading-tight">{view.result.name}</p>
            <p className="mt-2 text-sm text-muted">
              <span className="font-medium text-foreground">{view.result.price}</span>
              {view.result.duration ? <> · {view.result.duration}</> : null}
            </p>
            {view.result.description ? (
              <p className="mt-3 text-sm leading-relaxed text-pretty text-muted">{view.result.description}</p>
            ) : null}
            <div className="mt-5">
              <BookingButton
                link={view.result.booking}
                size="lg"
                className="w-full sm:w-auto"
                icon={<MessageCircle />}
                ariaLabel={`${view.result.booking.label} (${content.labels.whatsappHint})`}
              />
            </div>
          </div>
        ) : null}
      </div>

      {view.started ? (
        <button
          type="button"
          onClick={restart}
          className="press inline-flex min-h-11 items-center gap-2 self-start rounded-full px-2 text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
        >
          <RotateCcw aria-hidden className="size-4 stroke-[1.75]" />
          {content.labels.restart}
        </button>
      ) : null}
    </div>
  );
}
