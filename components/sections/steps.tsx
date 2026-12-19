import { LineArt, type IllustrationName } from "@/components/illustrations/line-art";
import type { StepData } from "@/lib/types";
import { cssVars } from "@/lib/utils";

/* Un'illustrazione per passo: si trasformano l'una nell'altra mentre i passi scorrono. */
const STEP_ART: IllustrationName[] = ["leaf", "oil", "stones"];

/**
 * Passi numerati: `<ol>` semantico, numero grande serif decorativo.
 *
 * Con le scroll-driven animations CSS (`.steps-scroll` in globals.css) la lista resta
 * fissata a schermo per un tratto breve: il passo attivo riceve un fondo morbido e
 * l'illustrazione cambia. Il testo non viene mai attenuato. Senza supporto o con
 * "Riduci movimento" è la lista statica, e le illustrazioni non compaiono.
 */
export function Steps({ steps }: { steps: StepData[] }) {
  return (
    <div className="steps-scroll">
      <div className="steps-sticky">
        <div aria-hidden className="steps-art mb-6 w-14 text-accent-ink md:mb-10 md:w-16">
          {steps.map((step, index) => (
            <span key={step.id} className="steps-art-layer" style={cssVars({ "--step": index })}>
              <LineArt name={STEP_ART[index % STEP_ART.length] ?? "leaf"} />
            </span>
          ))}
        </div>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {steps.map((step, index) => (
            <li
              key={step.id}
              className="steps-item relative flex gap-5 rounded-3xl p-4 md:flex-col md:gap-4 md:p-6"
              style={cssVars({ "--step": index })}
            >
              <span aria-hidden className="w-9 shrink-0 font-serif text-5xl leading-none text-accent-ink italic">
                {index + 1}
              </span>
              <div>
                <h3 className="font-serif text-2xl leading-tight">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-pretty text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
