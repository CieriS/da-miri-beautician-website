import { ArrowUpRight, Plus } from "lucide-react";
import { BookingButton } from "@/components/sections/booking-button";
import { ServiceCard, VariantPrices } from "@/components/sections/service-card";
import { AnimatedDetails } from "@/components/ui/animated-details";
import { Container } from "@/components/ui/container";
import { FadeUp, Stagger, StaggerItem } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { priceText } from "@/lib/format";
import type { Massage, MassagesContent } from "@/lib/types";

/** Sezione massaggi: fisarmonica su mobile, card da tablet in su. */
export function Services({ content }: { content: MassagesContent }) {
  const { intro, labels, footnote, advice, items } = content;

  return (
    <section id="massaggi" className="border-y border-border bg-surface py-20 sm:py-28 lg:py-44">
      <Container>
        <SectionHeading intro={intro} />

        {/* Mobile: elenco a fisarmonica, prezzi visibili senza aprire nulla. */}
        <Stagger as="ul" className="mt-10 border-t border-border md:hidden">
          {items.map((massage, index) => (
            <StaggerItem as="li" key={massage.id} className="border-b border-border">
              <MassageAccordionItem massage={massage} index={index} labels={labels} />
            </StaggerItem>
          ))}
        </Stagger>

        <Stagger as="ul" className="mt-16 hidden gap-4 md:grid md:grid-cols-2 lg:mt-24 xl:grid-cols-3 xl:gap-5">
          {items.map((massage, index) => (
            <StaggerItem as="li" key={massage.id} className="flex">
              <ServiceCard massage={massage} index={index} labels={labels} />
            </StaggerItem>
          ))}
        </Stagger>

        <FadeUp className="mt-10 flex flex-col gap-5 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between md:mt-14">
          <p className="max-w-xl text-sm leading-relaxed text-muted">{footnote}</p>
          <BookingButton
            link={advice}
            variant="secondary"
            size="md"
            className="w-full sm:w-auto"
            icon={<ArrowUpRight />}
          />
        </FadeUp>
      </Container>
    </section>
  );
}

interface MassageAccordionItemProps {
  massage: Massage;
  index: number;
  labels: MassagesContent["labels"];
}

/*
 * `<details>` nativo: accessibile e usabile senza JavaScript. Il primo è aperto di default.
 * Volutamente senza `name` (uno solo aperto alla volta): chiudere il massaggio sopra faceva
 * salire la pagina di ~435px e la riga appena toccata usciva dallo schermo.
 * Nel riepilogo il prezzo della durata più breve (la prima).
 */
function MassageAccordionItem({ massage, index, labels }: MassageAccordionItemProps) {
  const [first] = massage.variants;

  return (
    <AnimatedDetails defaultOpen={index === 0} className="group">
      <summary className="press press-soft flex min-h-22 cursor-pointer list-none items-center gap-3 py-5 transition-colors active:bg-foreground/[0.05] [&::-webkit-details-marker]:hidden">
        <span className="w-6 shrink-0 self-start pt-2 font-serif text-sm text-muted italic">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-[1.5rem] leading-[1.1] text-balance">{massage.name}</span>
          <span className="mt-1.5 block text-[10px] tracking-[0.18em] text-accent-ink uppercase">
            {massage.tagline}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-serif text-xl leading-tight whitespace-nowrap">
            {priceText(first.price, labels.priceFromShort)}
          </span>
          <span className="block text-[11px] text-muted">{first.duration}</span>
        </span>
        <span
          aria-hidden
          className="ml-1 flex size-9 shrink-0 items-center justify-center rounded-full border border-border transition-[rotate,background-color,border-color,color] duration-500 ease-soft group-expanded:rotate-45 group-expanded:border-accent group-expanded:bg-accent group-expanded:text-accent-foreground"
        >
          <Plus className="size-4" strokeWidth={1.5} />
        </span>
      </summary>

      <div className="expand-body pb-7 pl-9">
        <p className="leading-relaxed text-pretty text-muted">{massage.description}</p>
        <p className="mt-6 text-[10px] tracking-[0.2em] text-muted uppercase">{labels.includes}</p>
        <ul className="mt-3 space-y-2.5 text-[0.95rem]">
          {massage.details.map((detail) => (
            <li key={detail} className="flex items-start gap-3">
              <span aria-hidden className="mt-2.5 size-1 shrink-0 rounded-full bg-accent" />
              {detail}
            </li>
          ))}
        </ul>
        <div className="mt-6">
          <VariantPrices massage={massage} labels={labels} />
        </div>
        <BookingButton
          link={massage.booking}
          size="lg"
          className="mt-7 w-full"
          ariaLabel={`${massage.booking.label} (${labels.whatsappHint})`}
          icon={<ArrowUpRight />}
        />
      </div>
    </AnimatedDetails>
  );
}
