"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { scheduleIdleOnce } from "@/lib/motion";
import { BookingButton } from "@/components/sections/booking-button";
import { useWaxSelection } from "@/components/sections/wax-selection";
import type { BookingLink } from "@/lib/types";
import { cn } from "@/lib/utils";

/*
 * Barra di prenotazione fissa per smartphone, nella zona del pollice.
 * Compare dopo aver superato le CTA della hero (`[data-booking-bar="after"]`) e si
 * ritira quando è visibile la sezione contatti (`[data-booking-bar="hide"]`), che ha
 * già la sua CTA. Rispetta l'area sicura in basso dell'iPhone.
 * Dopo ~20 s visibile senza interazioni pulsa una sola volta (`.booking-nudge`), mai in
 * loop; con "Riduci movimento" la classe c'è ma l'animazione no.
 * Finché ci sono voci di ceretta scelte, al posto della CTA generica porta numero e totale:
 * è l'unico bottone per prenotarle su smartphone (quello della sezione si nasconde).
 */

const NUDGE_AFTER_MS = 20_000;
export function MobileBookingBar({ booking, whatsappHint }: { booking: BookingLink; whatsappHint: string }) {
  const { summary, swapNote } = useWaxSelection();
  const link = summary?.booking ?? booking;
  const [pastHero, setPastHero] = useState(false);
  const [nearContact, setNearContact] = useState(false);

  useEffect(() => {
    const heroActions = document.querySelector('[data-booking-bar="after"]');
    const contact = document.querySelector('[data-booking-bar="hide"]');
    const observers: IntersectionObserver[] = [];

    if (heroActions) {
      // Il margine in basso conta come "visibile" anche ciò che sta sotto la schermata: così
      // l'observer scatta pure quando un salto istantaneo scavalca le CTA senza mostrarle.
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry) setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0);
        },
        { rootMargin: "0px 0px 100000px 0px" },
      );
      observer.observe(heroActions);
      observers.push(observer);
    }

    if (contact) {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry) setNearContact(entry.isIntersecting);
      });
      observer.observe(contact);
      observers.push(observer);
    }

    return () => observers.forEach((observer) => observer.disconnect());
  }, []);

  const visible = pastHero && !nearContact;
  const [nudged, setNudged] = useState(false);

  useEffect(() => {
    if (!visible || nudged) return;
    return scheduleIdleOnce({ delay: NUDGE_AFTER_MS, target: window, onIdle: () => setNudged(true) });
  }, [visible, nudged]);

  return (
    <div
      data-mobile-booking-bar=""
      inert={!visible}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur-xl transition-[translate,opacity] duration-500 ease-soft md:hidden",
        visible ? "translate-y-0 opacity-100" : "translate-y-full opacity-0",
      )}
    >
      <div className={cn(nudged && "booking-nudge")}>
        {swapNote ? <p className="mb-2 text-center text-xs leading-snug text-foreground">{swapNote}</p> : null}
        {summary?.packNote ? (
          <p className="mb-2 text-center text-xs leading-snug text-accent-ink">{summary.packNote}</p>
        ) : null}
        <BookingButton
          link={link}
          size="lg"
          className="w-full"
          ariaLabel={`${link.label} (${whatsappHint})`}
          icon={<MessageCircle />}
          magnetic={false}
        />
      </div>
    </div>
  );
}
