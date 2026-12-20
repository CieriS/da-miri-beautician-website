"use client";

import { useRef, type MouseEvent, type ReactNode } from "react";
import { EASE_SOFT } from "@/lib/motion";

const DURATION_MS = 550;

interface AnimatedDetailsProps {
  /** Un `<summary>` come primo figlio, poi il contenuto. */
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

/**
 * `<details>` nativo che si apre e si chiude in altezza, uguale in tutti i browser.
 * L'altezza è misurata qui e non in CSS: Safari non ha `interpolate-size`, e anche dove c'è la
 * chiusura scattava. Senza JavaScript o con "Riduci movimento" resta il comportamento nativo.
 * Mentre si chiude ha ancora `open`, ma anche `data-closing` (variante `group-expanded:`).
 */
export function AnimatedDetails({ children, defaultOpen = false, className }: AnimatedDetailsProps) {
  const running = useRef<Animation | null>(null);

  function toggle(event: MouseEvent<HTMLDetailsElement>) {
    const details = event.currentTarget;
    const summary = details.querySelector("summary");
    if (!summary?.contains(event.target as Node)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();

    const opening = !details.open || "closing" in details.dataset;
    const from = details.offsetHeight;
    // Tocco durante il movimento: si riparte dall'altezza raggiunta.
    running.current?.cancel();

    delete details.dataset.closing;
    details.open = opening;
    const to = details.offsetHeight;
    if (!opening) {
      // Il contenuto resta visibile finché l'altezza non è arrivata.
      details.open = true;
      details.dataset.closing = "";
    }

    const animation = details.animate(
      { height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] },
      { duration: DURATION_MS, easing: `cubic-bezier(${EASE_SOFT.join()})` },
    );
    running.current = animation;
    animation.onfinish = () => {
      running.current = null;
      if (opening) return;
      details.open = false;
      delete details.dataset.closing;
    };
  }

  return (
    <details open={defaultOpen} className={className} onClick={toggle}>
      {children}
    </details>
  );
}
