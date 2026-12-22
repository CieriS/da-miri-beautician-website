import { PriceList } from "@/components/sections/price-list";
import { WaxBooking } from "@/components/sections/wax-selection";
import { Container } from "@/components/ui/container";
import { FadeUp, Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import type { WaxingContent } from "@/lib/types";

/** Sezione cerette: listino con righe selezionabili (donna, uomo, pacchetti) e un'unica CTA con il totale. */
export function Waxing({ content }: { content: WaxingContent }) {
  const { intro, labels, groups, selection } = content;

  return (
    <section id="cerette" className="py-20 sm:py-28 lg:py-44">
      <Container>
        <SectionHeading intro={intro} />
        <p className="mt-6 noscript:hidden text-sm leading-relaxed text-muted">{selection.labels.hint}</p>
        <Reveal className="mt-8 lg:mt-14">
          <PriceList
            groups={groups}
            labels={{ name: labels.treatment, price: labels.price, priceFromShort: labels.priceFromShort }}
          />
        </Reveal>
        <FadeUp className="mt-10 border-t border-border pt-8 lg:mt-16">
          <WaxBooking content={content} />
        </FadeUp>
      </Container>
    </section>
  );
}
