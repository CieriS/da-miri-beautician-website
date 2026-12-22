import { describe, expect, test } from "bun:test";
import { BOOKING_SERVICE, buildContent, rawContent, type RawContent } from "@/lib/content";
import { chooserReducer, chooserView, initialChooserState, type ChooserAction } from "@/lib/scelta";

const env = { year: 2026, whatsappNumber: "393471234567", siteUrl: "https://example.test", today: "2026-12-20" };
const clone = (): RawContent => structuredClone(rawContent);
const build = (raw: RawContent = rawContent) => buildContent(raw, env);
const messageOf = (href: string) => new URL(href).searchParams.get("text");

const { chooser, massages, waxing } = build();

describe("contenuti di data/scelta.json", () => {
  test("ogni scelta porta a un trattamento con prezzo e link WhatsApp", () => {
    const results = chooser.options.flatMap((option) =>
      option.followUp ? option.followUp.choices.flatMap((choice) => choice.result ?? []) : [option.result!],
    );
    expect(results.length).toBeGreaterThanOrEqual(3);
    for (const result of results) {
      expect(result.price).toMatch(/\d/);
      expect(result.booking.href.startsWith("https://wa.me/393471234567?text=")).toBe(true);
      expect(messageOf(result.booking.href)).toContain(result.name);
    }
  });

  test("il prezzo arriva dal listino, non da scelta.json", () => {
    const relax = chooser.options.find((option) => option.id === "rilassarmi")!.result!;
    const massage = massages.items.find((item) => item.id === "massaggio-rilassante")!;
    expect(relax.price).toBe(massage.variants[0]!.price.label);
    expect(relax.duration).toBe(massage.variants[0]!.duration);
    expect(relax.booking.service).toBe("massaggio-rilassante");
  });

  test("#32 ceretta: per lei e per lui portano al listino giusto, senza proporre un pacchetto", () => {
    const wax = chooser.options.find((option) => option.id === "ceretta")!;
    expect(wax.followUp?.choices.map((choice) => choice.label)).toEqual(["Per lei", "Per lui"]);
    const anchorOf = (id: string) => `#${waxing.groups.find((group) => group.id === id)!.anchor}`;
    expect(wax.followUp?.choices.map((choice) => choice.href)).toEqual([anchorOf("donna"), anchorOf("uomo")]);
    expect(wax.followUp?.choices.every((choice) => choice.result === undefined)).toBe(true);
  });

  test("una voce di ceretta si può ancora proporre come risultato, con data-service \"ceretta\"", () => {
    const raw = clone();
    raw.scelta.options[0]!.result = "pacchetto-uomo";
    const { chooser: custom, waxing: list } = build(raw);
    const item = list.groups.flatMap((group) => group.items).find((entry) => entry.id === "pacchetto-uomo")!;
    expect(custom.options[0]!.result!.price).toBe(item.price.label);
    expect(custom.options[0]!.result!.booking.service).toBe(BOOKING_SERVICE.waxing);
  });

  test("un cambio di prezzo nel listino arriva anche al risultato", () => {
    const raw = clone();
    raw.listino.massaggi[0]!.variants[0]!.price = 99;
    const relax = build(raw).chooser.options.find((option) => option.id === "rilassarmi")!.result!;
    expect(relax.price).toContain("99");
  });

  test("prezzo variabile mostrato con \"da\"", () => {
    const raw = clone();
    raw.scelta.options[0]!.result = "uomo-gambe";
    expect(build(raw).chooser.options[0]!.result!.price).toMatch(/^da /);
  });
});

describe("errori nei dati bloccano la build", () => {
  test("riferimento a un trattamento inesistente", () => {
    const raw = clone();
    raw.scelta.options[0]!.result = "massaggio-inventato";
    expect(() => build(raw)).toThrow(/massaggio-inventato.*listino/);
  });

  test("riferimento inesistente nel secondo livello", () => {
    const raw = clone();
    raw.scelta.options[3]!.followUp!.choices[1] = { id: "lui", label: "Per lui", result: "nulla" };
    expect(() => build(raw)).toThrow(/Per lui.*nulla/);
  });

  test("#32 listino inesistente, o risposta con result e listino insieme o nessuno dei due", () => {
    const missing = clone();
    missing.scelta.options[3]!.followUp!.choices[1]!.listino = "bambini";
    expect(() => build(missing)).toThrow(/Per lui.*bambini/);
    const both = clone();
    both.scelta.options[3]!.followUp!.choices[0]!.result = "ascelle";
    expect(() => build(both)).toThrow(/Per lei.*non entrambi/);
    const none = clone();
    delete none.scelta.options[3]!.followUp!.choices[0]!.listino;
    expect(() => build(none)).toThrow(/Per lei.*né nessuno/);
  });

  test("scelta senza result né followUp, o con entrambi", () => {
    const none = clone();
    delete none.scelta.options[0]!.result;
    expect(() => build(none)).toThrow(/result.*followUp/);
    const both = clone();
    both.scelta.options[0]!.followUp = structuredClone(both.scelta.options[3]!.followUp);
    expect(() => build(both)).toThrow(/non entrambi/);
  });

  test("secondo livello con una sola scelta", () => {
    const raw = clone();
    raw.scelta.options[3]!.followUp!.choices.pop();
    expect(() => build(raw)).toThrow(/almeno due/);
  });

  test("id duplicati e lista vuota", () => {
    const dup = clone();
    dup.scelta.options[1]!.id = dup.scelta.options[0]!.id;
    expect(() => build(dup)).toThrow(/duplicato/);
    const empty = clone();
    empty.scelta.options = [];
    expect(() => build(empty)).toThrow(/almeno una scelta/);
  });

  test("segnaposto sconosciuto nel testo del bottone", () => {
    const raw = clone();
    raw.scelta.labels.book = "Prenota {trattamento}";
    expect(() => build(raw)).toThrow(/Segnaposto/);
  });
});

/** Percorso con risposte di secondo livello che propongono un trattamento (oggi nei dati portano al listino). */
const withResults = (() => {
  const raw = clone();
  raw.scelta.options[3]!.followUp!.choices = [
    { id: "lei", label: "Per lei", result: "pacchetto-completo" },
    { id: "lui", label: "Per lui", result: "pacchetto-uomo" },
  ];
  return build(raw).chooser;
})();
const run = (...actions: ChooserAction[]) =>
  actions.reduce((state, action) => chooserReducer(withResults, state, action), initialChooserState);

describe("percorso", () => {
  test("all'inizio nessun risultato e niente Ricomincia", () => {
    expect(chooserView(chooser, initialChooserState)).toEqual({ followUp: null, result: null, started: false });
  });

  test("una scelta diretta dà subito il risultato", () => {
    const view = chooserView(withResults, run({ type: "option", id: "gambe" }));
    expect(view.followUp).toBeNull();
    expect(view.result?.id).toBe("massaggio-drenante-gambe");
    expect(view.started).toBe(true);
  });

  test("ceretta chiede per chi è, poi propone il pacchetto giusto", () => {
    const half = chooserView(withResults, run({ type: "option", id: "ceretta" }));
    expect(half.followUp?.question).toBe("Per chi è?");
    expect(half.result).toBeNull();
    const full = chooserView(withResults, run({ type: "option", id: "ceretta" }, { type: "choice", id: "lei" }));
    expect(full.result?.id).toBe("pacchetto-completo");
  });

  test("#32 una risposta che porta al listino non è uno stato del percorso", () => {
    const wax = chooserReducer(chooser, initialChooserState, { type: "option", id: "ceretta" });
    expect(chooserReducer(chooser, wax, { type: "choice", id: "lei" })).toEqual(wax);
    expect(chooserView(chooser, wax).result).toBeNull();
  });

  test("cambiare la prima risposta azzera la seconda", () => {
    const state = run({ type: "option", id: "ceretta" }, { type: "choice", id: "lui" }, { type: "option", id: "tensioni" });
    expect(state).toEqual({ optionId: "tensioni", choiceId: null });
  });

  test("ripremere la stessa scelta non perde il secondo livello", () => {
    const state = run({ type: "option", id: "ceretta" }, { type: "choice", id: "lui" }, { type: "option", id: "ceretta" });
    expect(state.choiceId).toBe("lui");
  });

  test("id sconosciuti o seconda scelta senza secondo livello: stato invariato", () => {
    expect(run({ type: "option", id: "boh" })).toEqual(initialChooserState);
    expect(run({ type: "option", id: "gambe" }, { type: "choice", id: "lei" })).toEqual({ optionId: "gambe", choiceId: null });
    expect(run({ type: "choice", id: "lei" })).toEqual(initialChooserState);
  });

  test("Ricomincia torna all'inizio", () => {
    expect(run({ type: "option", id: "ceretta" }, { type: "choice", id: "lei" }, { type: "restart" })).toEqual(initialChooserState);
  });
});

describe("disponibilità nei contenuti", () => {
  test("visibile prima della scadenza, nascosta dopo", () => {
    const raw = clone();
    raw.disponibilita = { testo: "Posti liberi sabato", attiva: true, scadenza: "2026-12-27" };
    expect(buildContent(raw, { ...env, today: "2026-12-27" }).availability).toBe("Posti liberi sabato");
    expect(buildContent(raw, { ...env, today: "2026-12-28" }).availability).toBeNull();
  });
});
