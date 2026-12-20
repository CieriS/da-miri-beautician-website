import { describe, expect, test } from "bun:test";
import { magnetOffset, scheduleIdleOnce, splitWords, staggerIndex, tapPress } from "@/lib/motion";

describe("staggerIndex", () => {
  test("restituisce l'indice entro il limite", () => {
    expect(staggerIndex(3)).toBe(3);
    expect(staggerIndex(20)).toBe(8);
    expect(staggerIndex(20, 4)).toBe(4);
  });

  test("valori non validi diventano 0", () => {
    expect(staggerIndex(-1)).toBe(0);
    expect(staggerIndex(Number.NaN)).toBe(0);
    expect(staggerIndex(2.7)).toBe(2);
  });
});

describe("splitWords", () => {
  test("divide su spazi multipli e ignora i bordi", () => {
    expect(splitWords("  Il tuo   momento\ndi relax ")).toEqual(["Il", "tuo", "momento", "di", "relax"]);
  });

  test("testo vuoto: nessuna parola", () => {
    expect(splitWords("   ")).toEqual([]);
  });
});

describe("magnetOffset", () => {
  const box = { left: 100, top: 100, width: 200, height: 50 };

  test("al centro non si sposta", () => {
    expect(magnetOffset({ x: 200, y: 125 }, box)).toEqual({ x: 0, y: 0 });
  });

  test("segue il puntatore in proporzione", () => {
    expect(magnetOffset({ x: 220, y: 129 }, box)).toEqual({ x: 5, y: 1 });
  });

  test("spostamento limitato a max per asse", () => {
    expect(magnetOffset({ x: 1000, y: -1000 }, box, 0.25, 8)).toEqual({ x: 8, y: -8 });
  });

  test("box senza dimensioni: nessuno spostamento", () => {
    expect(magnetOffset({ x: 5, y: 5 }, { left: 0, top: 0, width: 0, height: 0 })).toEqual({ x: 0, y: 0 });
  });
});

describe("scheduleIdleOnce", () => {
  function fakeTimers() {
    let now = 0;
    const timers = new Map<number, { at: number; callback: () => void }>();
    let id = 0;
    return {
      setTimer: (callback: () => void, ms: number) => {
        timers.set(++id, { at: now + ms, callback });
        return id;
      },
      clearTimer: (handle: unknown) => {
        timers.delete(handle as number);
      },
      advance(ms: number) {
        now += ms;
        for (const [key, timer] of [...timers]) {
          if (timer.at <= now) {
            timers.delete(key);
            timer.callback();
          }
        }
      },
      pending: () => timers.size,
    };
  }

  test("chiama onIdle una sola volta dopo il ritardo", () => {
    const timers = fakeTimers();
    const target = new EventTarget();
    let calls = 0;
    scheduleIdleOnce({ delay: 20_000, target, onIdle: () => calls++, ...timers });
    timers.advance(19_999);
    expect(calls).toBe(0);
    timers.advance(1);
    expect(calls).toBe(1);
    target.dispatchEvent(new Event("scroll"));
    timers.advance(60_000);
    expect(calls).toBe(1);
    expect(timers.pending()).toBe(0);
  });

  test("ogni interazione fa ripartire l'attesa", () => {
    const timers = fakeTimers();
    const target = new EventTarget();
    let calls = 0;
    scheduleIdleOnce({ delay: 1000, target, onIdle: () => calls++, ...timers });
    timers.advance(900);
    target.dispatchEvent(new Event("pointerdown"));
    timers.advance(900);
    expect(calls).toBe(0);
    timers.advance(100);
    expect(calls).toBe(1);
  });

  test("annullato prima del ritardo non chiama mai onIdle", () => {
    const timers = fakeTimers();
    const target = new EventTarget();
    let calls = 0;
    const cancel = scheduleIdleOnce({ delay: 1000, target, onIdle: () => calls++, ...timers });
    cancel();
    target.dispatchEvent(new Event("keydown"));
    timers.advance(5000);
    expect(calls).toBe(0);
    expect(timers.pending()).toBe(0);
  });
});

describe("tapPress", () => {
  test("preme quasi subito alla scala richiesta", () => {
    expect(tapPress(0.95, false)).toEqual({ scale: 0.95, transition: { duration: 0.05 } });
  });

  test("preferenza ancora ignota (server): si comporta come senza riduzione", () => {
    expect(tapPress(0.9, null)).toMatchObject({ scale: 0.9 });
  });

  test("con Riduci movimento non c'è alcuna scala", () => {
    expect(tapPress(0.95, true)).toBeUndefined();
  });
});
