import { Faq } from "@/components/sections/faq";
import { Steps } from "@/components/sections/steps";
import { Container } from "@/components/ui/container";
import { FadeUp } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import type { StepsContent } from "@/lib/types";

/**
 * "Come funziona": tre passi dalla richiesta all'appuntamento, poi le domande frequenti.
 * Il fondo `surface` sfuma in entrata e in uscita (`.section-tint`), senza bordi netti.
 * I passi non usano il fade-up: la loro animazione è legata allo scroll (`Steps`).
 */
export function HowItWorks({ content }: { content: StepsContent }) {
  const { intro, steps, faq } = content;

  return (
    <section id="come-funziona" className="section-tint relative isolate py-20 sm:py-28 lg:py-44">
      <Container>
        <SectionHeading intro={intro} />
        <div className="mt-10 lg:mt-20">
          <Steps steps={steps} />
        </div>
        {faq.items.length > 0 ? (
          <FadeUp className="mt-16 max-w-3xl lg:mt-28">
            <Faq title={faq.title} items={faq.items} />
          </FadeUp>
        ) : null}
      </Container>
    </section>
  );
}
