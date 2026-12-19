import { MessageCircle } from "lucide-react";
import { BookingButton } from "@/components/sections/booking-button";
import { PriceList } from "@/components/sections/price-list";
import { Container } from "@/components/ui/container";
import { FadeUp, Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import type { WaxingContent } from "@/lib/types";

/** Sezione cerette: listino per zona (donna, uomo, pacchetti) e un'unica CTA. */
export function Waxing({ content }: { content: WaxingContent }) {
  const { intro, labels, groups, booking } = content;

  return (
    <section id="cerette" className="py-20 sm:py-28 lg:py-44">
      <Container>
        <SectionHeading intro={intro} />
        <Reveal className="mt-10 lg:mt-20">
          <PriceList
            groups={groups}
            labels={{ name: labels.treatment, price: labels.price, priceFromShort: labels.priceFromShort }}
          />
        </Reveal>
        <FadeUp className="mt-10 border-t border-border pt-8 lg:mt-16">
          <BookingButton
            link={booking}
            variant="accent"
            size="lg"
            className="w-full sm:w-auto"
            ariaLabel={`${booking.label} (${labels.whatsappHint})`}
            icon={<MessageCircle />}
          />
        </FadeUp>
      </Container>
    </section>
  );
}
