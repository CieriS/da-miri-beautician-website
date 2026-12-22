/**
 * "Scegli in 3 tocchi": dalla risposta a "Cosa ti serve?" a un trattamento del listino.
 *
 * Due parti pure e testate:
 * - `resolveChooser` collega le scelte di `data/scelta.json` al listino già risolto
 *   (prezzi, link WhatsApp) e interrompe la build se un riferimento non esiste;
 * - `chooserReducer` / `chooserView` descrivono il percorso: il componente li usa e basta.
 */

import { interpolate, priceText } from "@/lib/format";
import type {
  BookingLink,
  ChoiceData,
  ChooserChoice,
  ChooserContent,
  ChooserResult,
  MassagesContent,
  SceltaData,
  WaxingContent,
} from "@/lib/types";

export interface ChooserDeps {
  massages: MassagesContent;
  waxing: WaxingContent;
  /** Crea il link WhatsApp con il messaggio "Vorrei prenotare: {service}". */
  bookService: (label: string, serviceName: string, service: string) => BookingLink;
  /** Valore di `data-service` per le cerette (uno solo, come nella sezione cerette). */
  waxingService: string;
}

function assertUnique(ids: string[], where: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) throw new Error(`[data] scelta.json: id "${id}" duplicato in ${where}.`);
    seen.add(id);
  }
}

export function resolveChooser(data: SceltaData, deps: ChooserDeps): ChooserContent {
  const { massages, waxing } = deps;
  const fromShort = massages.labels.priceFromShort;

  const resolveResult = (ref: string, owner: string): ChooserResult => {
    const massage = massages.items.find((item) => item.id === ref);
    if (massage) {
      const [first] = massage.variants;
      if (!first) throw new Error(`[data] "${massage.name}": nessuna durata.`);
      return {
        id: massage.id,
        name: massage.name,
        description: massage.description,
        price: priceText(first.price, fromShort),
        duration: first.duration,
        booking: deps.bookService(
          interpolate(data.labels.book, { service: massage.name.toLowerCase() }),
          massage.name,
          massage.id,
        ),
      };
    }
    for (const group of waxing.groups) {
      const item = group.items.find((entry) => entry.id === ref);
      if (!item) continue;
      const name = `Ceretta — ${item.name}`;
      return {
        id: item.id,
        name,
        description: item.note,
        price: priceText(item.price, fromShort),
        booking: deps.bookService(
          interpolate(data.labels.book, { service: "la ceretta" }),
          name,
          deps.waxingService,
        ),
      };
    }
    throw new Error(
      `[data] scelta.json: "${owner}" rimanda a "${ref}", che non esiste in data/listino.json (usa l'id di un massaggio o di una ceretta).`,
    );
  };

  const resolveChoice = ({ id, label, result, listino }: ChoiceData, owner: string): ChooserChoice => {
    if ((result === undefined) === (listino === undefined)) {
      throw new Error(`[data] scelta.json: "${owner}" deve avere "result" oppure "listino", non entrambi né nessuno.`);
    }
    if (listino === undefined) return { id, label, result: resolveResult(result as string, owner) };
    const group = waxing.groups.find((entry) => entry.id === listino);
    if (!group) {
      throw new Error(`[data] scelta.json: "${owner}" rimanda al listino "${listino}", che non esiste fra le cerette di data/listino.json.`);
    }
    return { id, label, href: `#${group.anchor}` };
  };

  if (data.options.length === 0) throw new Error("[data] scelta.json: serve almeno una scelta in \"options\".");
  assertUnique(data.options.map((option) => option.id), "options");

  return {
    intro: data.intro,
    question: data.question,
    labels: { resultTitle: data.labels.resultTitle, restart: data.labels.restart, whatsappHint: data.labels.whatsappHint },
    options: data.options.map((option) => {
      const hasResult = option.result !== undefined;
      const hasFollowUp = option.followUp !== undefined;
      if (hasResult === hasFollowUp) {
        throw new Error(`[data] scelta.json: "${option.label}" deve avere "result" oppure "followUp", non entrambi né nessuno.`);
      }
      if (option.followUp) {
        if (option.followUp.choices.length < 2) {
          throw new Error(`[data] scelta.json: "${option.label}": servono almeno due scelte in "followUp".`);
        }
        assertUnique(option.followUp.choices.map((choice) => choice.id), `followUp di "${option.label}"`);
        return {
          id: option.id,
          label: option.label,
          hint: option.hint,
          followUp: {
            question: option.followUp.question,
            choices: option.followUp.choices.map((choice) => resolveChoice(choice, `${option.label} → ${choice.label}`)),
          },
        };
      }
      return { id: option.id, label: option.label, hint: option.hint, result: resolveResult(option.result as string, option.label) };
    }),
  };
}

/* ─────────────────────────────── Percorso ─────────────────────────────── */

export interface ChooserState {
  optionId: string | null;
  choiceId: string | null;
}

export type ChooserAction =
  | { type: "option"; id: string }
  | { type: "choice"; id: string }
  | { type: "restart" };

export const initialChooserState: ChooserState = { optionId: null, choiceId: null };

/**
 * Cambiare la prima risposta azzera la seconda; id sconosciuti lasciano lo stato com'è.
 * Le risposte che portano al listino sono link: non passano da qui.
 */
export function chooserReducer(content: ChooserContent, state: ChooserState, action: ChooserAction): ChooserState {
  switch (action.type) {
    case "restart":
      return initialChooserState;
    case "option": {
      if (!content.options.some((option) => option.id === action.id)) return state;
      if (state.optionId === action.id) return state;
      return { optionId: action.id, choiceId: null };
    }
    case "choice": {
      const option = content.options.find((entry) => entry.id === state.optionId);
      if (!option?.followUp?.choices.some((choice) => choice.id === action.id && choice.result)) return state;
      return { ...state, choiceId: action.id };
    }
  }
}

export interface ChooserView {
  /** Domanda di secondo livello da mostrare (es. "Per chi è?"), se serve. */
  followUp: NonNullable<ChooserContent["options"][number]["followUp"]> | null;
  result: ChooserResult | null;
  /** Quanti tocchi sono già stati fatti: serve a mostrare "Ricomincia". */
  started: boolean;
}

export function chooserView(content: ChooserContent, state: ChooserState): ChooserView {
  const option = content.options.find((entry) => entry.id === state.optionId);
  if (!option) return { followUp: null, result: null, started: false };
  if (!option.followUp) return { followUp: null, result: option.result ?? null, started: true };
  const choice = option.followUp.choices.find((entry) => entry.id === state.choiceId);
  return { followUp: option.followUp, result: choice?.result ?? null, started: true };
}
