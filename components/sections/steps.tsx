import type { StepData } from "@/lib/types";

/** Passi numerati: `<ol>` semantico, numero grande serif decorativo. */
export function Steps({ steps }: { steps: StepData[] }) {
  return (
    <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
      {steps.map((step, index) => (
        <li key={step.id} className="flex gap-5 md:flex-col md:gap-4">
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
  );
}
