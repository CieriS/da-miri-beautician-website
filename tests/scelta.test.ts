import { describe, expect, test } from "bun:test";
import { BOOKING_SERVICE, buildContent, rawContent, type RawContent } from "@/lib/content";
import { chooserReducer, chooserView, initialChooserState, type ChooserAction } from "@/lib/scelta";

const env = { year: 2026, whatsappNumber: "393471234567", siteUrl: "https://example.test", today: "2026-12-20" };
const clone = (): RawContent => structuredClone(rawContent);
const build = (raw: RawContent = rawContent) => buildContent(raw, env);
const messageOf = (href: string) => new URL(href).searchParams.get("text");

const { chooser, massages, waxing } = build();
const run = (...actions: ChooserAction[]) =>
  actions.reduce((state, action) => chooserReducer(chooser, state, action), initialChooserState);

describe("contenuti di data/scelta.json", () => {
  test("ogni scelta porta a un trattamento con prezzo e link WhatsApp", () => {
    const results = chooser.options.flatMap((option) =>
      option.followUp ? option.followUp.choices.map((choice) => choice.result) : [option.result!],
    );
    expect(results.length).toBeGreaterThanOrEqual(4);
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

  test("ceretta: percorso per lei e per lui, data-service \"ceretta\"", () => {
    const wax = chooser.options.find((option) => option.id === "ceretta")!;
    expect(wax.followUp?.choices.map((choice) => choice.label)).toEqual(["Per lei", "Per lui"]);
    const men = wax.followUp!.choices.find((choice) => choice.id === "lui")!.result;
    const menItem = waxing.groups.flatMap((group) => group.items).find((item) => item.id === "pacchetto-uomo")!;
    expect(men.price).toBe(menItem.price.label);
    expect(men.booking.service).toBe(BOOKING_SERVICE.waxing);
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
    raw.scelta.options[3]!.followUp!.choices[1]!.result = "nulla";
    expect(() => build(raw)).toThrow(/Per lui/);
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

describe("percorso", () => {
  test("all'inizio nessun risultato e niente Ricomincia", () => {
    expect(chooserView(chooser, initialChooserState)).toEqual({ followUp: null, result: null, started: false });
  });

  test("una scelta diretta dà subito il risultato", () => {
    const view = chooserView(chooser, run({ type: "option", id: "gambe" }));
    expect(view.followUp).toBeNull();
    expect(view.result?.id).toBe("massaggio-drenante-gambe");
    expect(view.started).toBe(true);
  });

  test("ceretta chiede per chi è, poi propone il pacchetto giusto", () => {
    const half = chooserView(chooser, run({ type: "option", id: "ceretta" }));
    expect(half.followUp?.question).toBe("Per chi è?");
    expect(half.result).toBeNull();
    const full = chooserView(chooser, run({ type: "option", id: "ceretta" }, { type: "choice", id: "lei" }));
    expect(full.result?.id).toBe("pacchetto-completo");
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
