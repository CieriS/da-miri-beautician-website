import { AvailabilityNote } from "@/components/sections/availability-note";
import { Chooser } from "@/components/sections/chooser";
import { Container } from "@/components/ui/container";
import { RichTitle } from "@/components/ui/rich-title";
import { Eyebrow } from "@/components/ui/section-heading";
import type { ChooserContent } from "@/lib/types";

/**
 * Subito sotto la hero: la disponibilità della settimana (se c'è) accanto alla
 * prima CTA e il percorso "Scegli in 3 tocchi".
 */
export function ChooseTreatment({ content, availability }: { content: ChooserContent; availability: string | null }) {
  const { intro } = content;
  return (
    <section id="scegli" aria-labelledby="scegli-title" className="py-14 sm:py-20 lg:py-28">
      <Container className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-x-10">
        <div className="lg:col-span-5">
          <AvailabilityNote text={availability} className="mb-8" />
          <Eyebrow>{intro.eyebrow}</Eyebrow>
          <h2 id="scegli-title" className="mt-5 font-serif text-display-md text-balance">
            <RichTitle value={intro.title} />
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-pretty text-muted">{intro.description}</p>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <Chooser content={content} />
        </div>
      </Container>
    </section>
  );
}
