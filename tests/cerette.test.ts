import { describe, expect, test } from "bun:test";
import { describeSwap, isRowSelected, summarizeSelection, toggleRow } from "@/lib/cerette";
import { BOOKING_SERVICE, buildContent, rawContent, type RawContent } from "@/lib/content";

const env = { year: 2026, whatsappNumber: "393471234567", siteUrl: "https://example.test" };
const clone = (): RawContent => structuredClone(rawContent);

/** Listino di prova: i test non dipendono dai prezzi veri, che cambieranno. */
function withPrices(edit?: (raw: RawContent) => void) {
  const raw = clone();
  raw.listino.cerette = [
    {
      id: "donna",
      title: "Donna",
      items: [
        { id: "ascelle", name: "Ascelle", price: 10 },
        { id: "mezza-gamba", name: "Mezza gamba", price: 15 },
        { id: "gamba-intera", name: "Gamba intera", price: 25 },
        { id: "inguine", name: "Inguine", price: 12 },
      ],
    },
    {
      id: "uomo",
      title: "Uomo",
      items: [
        { id: "uomo-ascelle", name: "Ascelle", price: 12 },
        { id: "uomo-gambe", name: "Gambe intere", priceFrom: 30 },
      ],
    },
    {
      id: "pacchetti",
      title: "Pacchetti",
      highlight: true,
      items: [
        { id: "completo", name: "Completo", price: 40, includes: ["gamba-intera", "inguine", "ascelle"] },
        { id: "estate", name: "Estate", price: 22, includes: ["mezza-gamba", "ascelle"] },
      ],
    },
  ];
  edit?.(raw);
  return buildContent(raw, env).waxing;
}

const waxing = withPrices();
const packs = (raw: RawContent) => raw.listino.cerette[2]!.items;
/** Tocca le righe una dopo l'altra, come farebbe chi usa il sito. */
const tap = (content: typeof waxing, ...ids: string[]) =>
  ids.reduce<string[]>((selected, id) => toggleRow(content.groups, selected, id), []);
const summary = (content: typeof waxing, ...ids: string[]) => summarizeSelection(content, tap(content, ...ids));
const plain = (text: string | undefined) => text?.replace(/\u00a0/g, " ");
const messageOf = (href: string | undefined) => new URL(href!).searchParams.get("text")!;

describe("#33 risparmio dei pacchetti", () => {
  const saving = (edit?: (raw: RawContent) => void) =>
    withPrices(edit).groups[2]!.items.find((item) => item.id === "completo")!.saving;

  test("positivo: somma delle voci meno il prezzo del pacchetto", () => {
    expect(saving()?.value).toBe(7);
    expect(plain(saving()?.label)).toBe("Risparmi 7 €");
  });

  test("nullo o negativo: non si mostra", () => {
    expect(saving((raw) => { packs(raw)[0]!.price = 47; })).toBeNull();
    expect(saving((raw) => { packs(raw)[0]!.price = 50; })).toBeNull();
  });

  test("pacchetto con prezzo variabile: risparmio non garantito, non si mostra", () => {
    expect(saving((raw) => { packs(raw)[0] = { id: "completo", name: "C", priceFrom: 40, includes: ["gamba-intera", "inguine", "ascelle"] }; })).toBeNull();
  });

  test("le voci singole non hanno risparmio", () => {
    expect(waxing.groups[0]!.items.every((item) => item.saving === null && item.includes.length === 0)).toBe(true);
  });

  test.each([
    ["inesistente", ["ascelle", "gomito"], /"Completo".*"gomito".*listino/],
    ["un altro pacchetto", ["ascelle", "estate"], /"Completo".*"estate"/],
    ["ripetuta", ["ascelle", "ascelle"], /"Completo".*"ascelle".*volte/],
    ["una sola", ["ascelle"], /"Completo".*almeno due/],
    ["vuoto", [], /"Completo".*almeno due/],
  ])("voce %s: la build si ferma con un errore chiaro", (_, includes, message) => {
    expect(() => withPrices((raw) => { packs(raw)[0]!.includes = includes; })).toThrow(message);
  });

  test("listino vero: ogni pacchetto dichiara le sue voci", () => {
    const real = buildContent(rawContent, env).waxing.groups.find((group) => group.id === "pacchetti")!;
    expect(real.items.length).toBeGreaterThan(0);
    for (const item of real.items) expect(item.includes.length).toBeGreaterThanOrEqual(2);
  });
});

describe("#33 durata facoltativa", () => {
  test("assente: nessun campo; presente: arriva per voce e per gruppo", () => {
    expect(waxing.groups[0]!.duration).toBeUndefined();
    expect(waxing.groups[0]!.items[0]!.duration).toBeUndefined();
    const timed = withPrices((raw) => {
      raw.listino.cerette[0]!.duration = "un'ora circa";
      raw.listino.cerette[0]!.items[0]!.duration = "un quarto d'ora";
    });
    expect(timed.groups[0]!.duration).toBe("un'ora circa");
    expect(timed.groups[0]!.items[0]!.duration).toBe("un quarto d'ora");
  });
});

describe("#31 totale della selezione", () => {
  test("nessuna selezione: nessun riepilogo", () => {
    expect(summary(waxing)).toBeNull();
  });

  test("una voce e più voci", () => {
    const one = summary(waxing, "ascelle")!;
    expect(one.count).toBe(1);
    expect(plain(one.text)).toBe("1 parte · 10 €");
    const two = summary(waxing, "ascelle", "inguine")!;
    expect(two.total).toMatchObject({ value: 22, isFrom: false });
    expect(plain(two.text)).toBe("2 parti · 22 €");
    expect(two.packNote).toBeNull();
  });

  test("con una voce \"da\" il totale è \"da X €\"", () => {
    const from = summary(waxing, "uomo-ascelle", "uomo-gambe")!;
    expect(from.total).toMatchObject({ value: 42, isFrom: true });
    expect(plain(from.text)).toBe("2 parti · da 42 €");
  });

  test("le voci di un pacchetto, in qualunque ordine, prendono il prezzo del pacchetto", () => {
    const pack = summary(waxing, "ascelle", "gamba-intera", "inguine")!;
    expect(pack.count).toBe(3);
    expect(pack.total.value).toBe(40);
    expect(plain(pack.packNote ?? "")).toBe("Prezzo pacchetto · Risparmi 7 €");
  });

  test("toccare il pacchetto equivale a toccare le sue voci", () => {
    expect([...tap(waxing, "completo")].sort()).toEqual([...tap(waxing, "ascelle", "gamba-intera", "inguine")].sort());
    expect(summary(waxing, "completo")).toEqual(summary(waxing, "inguine", "ascelle", "gamba-intera"));
  });

  test("pacchetto più una voce fuori dal pacchetto", () => {
    const extra = summary(waxing, "completo", "uomo-gambe")!;
    expect(extra.count).toBe(4);
    expect(extra.total).toMatchObject({ value: 70, isFrom: true });
  });

  test("due pacchetti con una voce in comune: la voce si paga una volta, vince il totale più basso", () => {
    const both = summary(waxing, "completo", "estate")!;
    expect(both.count).toBe(4);
    // completo (40) + mezza gamba (15) = 55, meglio di estate (22) + gamba (25) + inguine (12) = 59.
    expect(both.total.value).toBe(55);
    const reversed = summary(waxing, "estate", "completo")!;
    expect(reversed.total.value).toBe(55);
  });

  test("due pacchetti senza voci in comune: si applicano entrambi", () => {
    const content = withPrices((raw) => {
      packs(raw)[1] = { id: "lui", name: "Lui", price: 35, includes: ["uomo-ascelle", "uomo-gambe"] };
    });
    const both = summary(content, "completo", "lui")!;
    expect(both.total).toMatchObject({ value: 75, isFrom: false });
    expect(plain(both.packNote ?? "")).toBe("Prezzo pacchetto · Risparmi 14 €");
  });

  test("pacchetto che costa quanto le voci: prezzo del pacchetto, nessun risparmio dichiarato", () => {
    const even = summary(withPrices((raw) => { packs(raw)[0]!.price = 47; }), "completo")!;
    expect(even.total.value).toBe(47);
    expect(even.packNote).toBe("Prezzo pacchetto");
  });

  test("pacchetto più caro delle voci: si paga il totale più basso", () => {
    const dear = summary(withPrices((raw) => { packs(raw)[0]!.price = 60; }), "completo")!;
    expect(dear.total.value).toBe(47);
    expect(dear.packNote).toBeNull();
  });

  test("id sconosciuti ignorati", () => {
    expect(toggleRow(waxing.groups, ["ascelle"], "gomito")).toEqual(["ascelle"]);
    expect(summarizeSelection(waxing, ["gomito"])).toBeNull();
  });
});

describe("#31 righe selezionate", () => {
  const selected = (id: string, ...taps: string[]) => isRowSelected(waxing.groups, tap(waxing, ...taps), id);

  test("il pacchetto risulta scelto quando lo sono tutte le sue voci", () => {
    expect(selected("completo", "gamba-intera", "inguine")).toBe(false);
    expect(selected("completo", "gamba-intera", "inguine", "ascelle")).toBe(true);
    expect(selected("ascelle", "completo")).toBe(true);
  });

  test("togliere una voce già inclusa nel pacchetto lascia le altre a prezzo singolo", () => {
    expect(selected("completo", "completo", "ascelle")).toBe(false);
    expect(summary(waxing, "completo", "ascelle")!.total.value).toBe(37);
  });

  test("togliere un pacchetto tiene le voci che servono all'altro", () => {
    expect([...tap(waxing, "completo", "estate", "estate")].sort()).toEqual(["ascelle", "gamba-intera", "inguine"]);
    expect([...tap(waxing, "completo", "estate", "completo")].sort()).toEqual(["ascelle", "mezza-gamba"]);
  });

  test("un pacchetto contenuto in un altro si può comunque togliere", () => {
    const nested = withPrices((raw) => { packs(raw)[1]!.includes = ["inguine", "ascelle"]; });
    expect(tap(nested, "completo", "estate")).toEqual(["gamba-intera"]);
  });

  test("stesso nome per donna e uomo: due voci distinte", () => {
    expect(selected("uomo-ascelle", "ascelle")).toBe(false);
    expect(summary(waxing, "ascelle", "uomo-ascelle")!.total.value).toBe(22);
  });

  test("deselezione completa: si torna a nessun riepilogo", () => {
    expect(summary(waxing, "ascelle", "completo", "completo")).toBeNull();
    expect(tap(waxing, "ascelle", "ascelle")).toEqual([]);
  });
});

describe("#31 bottone e messaggio WhatsApp", () => {
  test("elenca le voci nell'ordine del listino, con il totale", () => {
    const { booking } = summary(waxing, "inguine", "ascelle")!;
    expect(plain(booking.label)).toBe("Prenota 2 parti · 22 €");
    expect(booking.href.startsWith("https://wa.me/393471234567?text=")).toBe(true);
    expect(messageOf(booking.href)).toBe(
      "Ciao Miriana! Vorrei prenotare: ceretta donna (ascelle, inguine), totale 22 €. Quando hai disponibilità?",
    );
  });

  test("donna e uomo insieme: ogni voce sotto il suo listino", () => {
    expect(messageOf(summary(waxing, "uomo-gambe", "ascelle", "uomo-ascelle")!.booking.href)).toContain(
      "ceretta donna (ascelle) + uomo (ascelle, gambe intere), totale da 52 €",
    );
  });

  test("un pacchetto elenca le sue voci, il suo nome e il suo prezzo", () => {
    expect(messageOf(summary(waxing, "completo")!.booking.href)).toBe(
      'Ciao Miriana! Vorrei prenotare: ceretta donna (ascelle, gamba intera, inguine), pacchetto "Completo", totale 40 €. Quando hai disponibilità?',
    );
  });

  test("due pacchetti con una voce in comune: il messaggio nomina solo quello applicato", () => {
    const message = messageOf(summary(waxing, "completo", "estate")!.booking.href);
    expect(message).toContain('pacchetto "Completo", totale 55 €');
    expect(message).not.toContain("Estate");
  });

  test("due pacchetti applicati: il messaggio li nomina entrambi", () => {
    const content = withPrices((raw) => {
      packs(raw)[1] = { id: "lui", name: "Lui", price: 35, includes: ["uomo-ascelle", "uomo-gambe"] };
    });
    expect(messageOf(summary(content, "lui", "completo")!.booking.href)).toContain('pacchetto "Completo", "Lui", totale 75 €');
  });

  test("pacchetto non conveniente, quindi non applicato: non si nomina", () => {
    const dear = withPrices((raw) => { packs(raw)[0]!.price = 60; });
    expect(messageOf(summary(dear, "completo")!.booking.href)).not.toContain("pacchetto");
  });

  test("data-service resta \"ceretta\" e senza selezione il messaggio è quello di sempre", () => {
    expect(summary(waxing, "ascelle")!.booking.service).toBe(BOOKING_SERVICE.waxing);
    expect(messageOf(waxing.booking.href)).toBe("Ciao Miriana! Vorrei prenotare: una ceretta. Quando hai disponibilità?");
  });

  test.each(["summary", "button", "message", "messageWithPack", "saving", "swap"] as const)(
    "un segnaposto sbagliato in selection.%s ferma la build",
    (key) => {
      expect(() => withPrices((raw) => { raw.services.waxing.selection[key] = "Prova {refuso}"; })).toThrow(/\{refuso\}/);
    },
  );
});

describe("#31 voce più grande al posto della più piccola", () => {
  const women = (raw: RawContent) => raw.listino.cerette[0]!.items;
  const leg = (raw: RawContent) => women(raw).find((item) => item.id === "gamba-intera")!;
  const content = withPrices((raw) => { leg(raw).replaces = ["mezza-gamba"]; });
  const swap = (before: string[], id: string) => describeSwap(content, before, toggleRow(content.groups, before, id));

  test("la grande toglie la piccola: non si sommano", () => {
    expect(tap(content, "mezza-gamba", "gamba-intera")).toEqual(["gamba-intera"]);
    expect(summary(content, "mezza-gamba", "gamba-intera")!.total.value).toBe(25);
  });

  test("caso inverso: vale l'ultimo tocco, la piccola toglie la grande", () => {
    expect(tap(content, "gamba-intera", "mezza-gamba")).toEqual(["mezza-gamba"]);
  });

  test("togliere la grande non rimette la piccola", () => {
    expect(tap(content, "mezza-gamba", "gamba-intera", "gamba-intera")).toEqual([]);
  });

  test("le altre voci restano", () => {
    expect(tap(content, "ascelle", "mezza-gamba", "gamba-intera")).toEqual(["ascelle", "gamba-intera"]);
  });

  test("la grande scioglie il pacchetto con la piccola: ascelle torna a prezzo singolo", () => {
    const selected = tap(content, "estate", "gamba-intera");
    expect(isRowSelected(content.groups, selected, "estate")).toBe(false);
    const after = summarizeSelection(content, selected)!;
    expect(after.total.value).toBe(35);
    expect(messageOf(after.booking.href)).not.toContain("pacchetto");
  });

  test("scegliere un pacchetto toglie la voce alternativa e scioglie l'altro pacchetto", () => {
    const selected = tap(content, "completo", "estate");
    expect([...selected].sort()).toEqual(["ascelle", "inguine", "mezza-gamba"]);
    expect(isRowSelected(content.groups, selected, "completo")).toBe(false);
    expect(summarizeSelection(content, selected)!.total.value).toBe(34);
    expect([...tap(content, "estate", "completo")].sort()).toEqual(["ascelle", "gamba-intera", "inguine"]);
  });

  test("il cambio si spiega nei due versi, anche dal pacchetto; senza cambio nessuna nota", () => {
    expect(swap(["mezza-gamba"], "gamba-intera")).toBe("Gamba intera al posto di Mezza gamba");
    expect(swap(["gamba-intera"], "mezza-gamba")).toBe("Mezza gamba al posto di Gamba intera");
    expect(swap(["gamba-intera"], "estate")).toBe("Mezza gamba al posto di Gamba intera");
    expect(swap(["ascelle"], "gamba-intera")).toBeNull();
    expect(swap(["gamba-intera"], "gamba-intera")).toBeNull();
  });

  test("senza il campo le due voci si sommano come prima", () => {
    expect(summary(waxing, "mezza-gamba", "gamba-intera")!.total.value).toBe(40);
  });

  test.each([
    ["inesistente", "gomito", /"Gamba intera".*"gomito".*listino/],
    ["se stessa", "gamba-intera", /"Gamba intera".*"gamba-intera"/],
    ["un pacchetto", "estate", /"Gamba intera".*"estate".*pacchetto/],
  ])("replaces con %s: la build si ferma", (_, id, message) => {
    expect(() => withPrices((raw) => { leg(raw).replaces = [id]; })).toThrow(message);
  });

  test("replaces su un pacchetto, o pacchetto con due voci alternative: la build si ferma", () => {
    expect(() => withPrices((raw) => { packs(raw)[0]!.replaces = ["mezza-gamba"]; })).toThrow(/"Completo".*replaces/);
    expect(() => withPrices((raw) => {
      leg(raw).replaces = ["mezza-gamba"];
      packs(raw)[1]!.includes = ["mezza-gamba", "gamba-intera"];
    })).toThrow(/"Estate".*"gamba-intera".*"mezza-gamba"/);
  });

  test("listino vero: gamba intera e inguine totale", () => {
    const real = buildContent(rawContent, env).waxing;
    expect(tap(real, "mezza-gamba", "gamba-intera")).toEqual(["gamba-intera"]);
    expect(tap(real, "inguine", "inguine-totale")).toEqual(["inguine-totale"]);
  });
});
