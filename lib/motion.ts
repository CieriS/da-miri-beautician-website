import type { TargetAndTransition, Transition } from "framer-motion";

/** Curva "soft" condivisa con il CSS (`--ease-soft`). */
export const EASE_SOFT = [0.22, 1, 0.36, 1] as const;

/** Spring per micro-interazioni di hover e tap: reattiva ma mai nervosa. */
export const hoverSpring: Transition = {
  type: "spring",
  stiffness: 180,
  damping: 20,
  mass: 0.6,
};

/**
 * Pressione al tocco di un elemento Framer Motion: quasi immediata, così si vede anche con un
 * tocco brevissimo; il ritorno usa la spring dell'elemento. Con "Riduci movimento" nessuna scala
 * (`MotionConfig` toglierebbe solo la transizione, lasciando lo scatto).
 */
export function tapPress(scale: number, reduceMotion: boolean | null): TargetAndTransition | undefined {
  return reduceMotion ? undefined : { scale, transition: { duration: 0.05 } };
}

/* ───────────────────────── Logica pura delle animazioni ─────────────────────────
 * Nessun accesso al DOM globale: i componenti passano misure ed eventi, i test
 * (`tests/motion.test.ts`) verificano i casi limite. */

/** Indice di cascata limitato: oltre `cap` gli elementi partono insieme (liste lunghe mai lente). */
export function staggerIndex(index: number, cap = 8): number {
  if (!Number.isFinite(index) || index < 0) return 0;
  return Math.min(Math.floor(index), cap);
}

/** Divide un testo in parole conservando gli spazi come separatori (per l'ingresso parola per parola). */
export function splitWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Spostamento "magnetico" di un bottone verso il puntatore: proporzionale alla distanza
 * dal centro (`strength`), limitato a `max` px per asse. Sempre piccolo e reversibile.
 */
export function magnetOffset(
  pointer: { x: number; y: number },
  box: Box,
  strength = 0.25,
  max = 8,
): { x: number; y: number } {
  if (box.width <= 0 || box.height <= 0) return { x: 0, y: 0 };
  const clamp = (value: number) => Math.max(-max, Math.min(max, value));
  const dx = pointer.x - (box.left + box.width / 2);
  const dy = pointer.y - (box.top + box.height / 2);
  return { x: clamp(dx * strength), y: clamp(dy * strength) };
}

export interface IdleOnceOptions {
  /** Millisecondi senza interazioni prima di chiamare `onIdle`. */
  delay: number;
  /** Dove ascoltare le interazioni (di solito `window`). */
  target: EventTarget;
  onIdle: () => void;
  events?: readonly string[];
  setTimer?: (callback: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

const IDLE_EVENTS = ["pointerdown", "keydown", "scroll", "touchstart", "wheel"] as const;

/**
 * Chiama `onIdle` una sola volta dopo `delay` ms senza interazioni; ogni interazione
 * fa ripartire l'attesa. Dopo la chiamata si stacca: mai ripetuto in loop.
 * Restituisce la funzione che annulla tutto.
 */
export function scheduleIdleOnce({
  delay,
  target,
  onIdle,
  events = IDLE_EVENTS,
  setTimer = (callback, ms) => setTimeout(callback, ms),
  clearTimer = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
}: IdleOnceOptions): () => void {
  let handle: unknown;
  let done = false;

  const stop = () => {
    clearTimer(handle);
    events.forEach((name) => target.removeEventListener(name, restart));
  };
  function restart() {
    if (done) return;
    clearTimer(handle);
    handle = setTimer(() => {
      done = true;
      stop();
      onIdle();
    }, delay);
  }

  events.forEach((name) => target.addEventListener(name, restart, { passive: true }));
  restart();
  return () => {
    done = true;
    stop();
  };
}
