import { ArrowUp, Clock, Lock, MessageCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BookingButton } from "@/components/sections/booking-button";
import { Container } from "@/components/ui/container";
import { HoverCard } from "@/components/ui/hover-card";
import { Logo } from "@/components/ui/logo";
import { Stagger, StaggerItem } from "@/components/ui/reveal";
import { RichTitle } from "@/components/ui/rich-title";
import { Eyebrow } from "@/components/ui/section-heading";
import type { ContactContent } from "@/lib/types";

export function Contact({ content }: { content: ContactContent }) {
  const { intro, booking, hours, privacy, quickContact, footer } = content;

  /* `overflow-clip` e non `hidden`: con `hidden` il footer diventa il contenitore di scroll su cui
   * `view()` misura la sottolineatura del titolo, che restava ferma (issue #24). `flow-root` tiene
   * dentro il margine negativo del nome gigante, come faceva `hidden`: senza, il footer si allunga. */
  return (
    <footer
      id="contatti"
      data-booking-bar="hide"
      className="relative flow-root overflow-clip pt-20 sm:pt-28 lg:pt-44"
    >
      <Container>
        {/* CTA finale */}
        <Stagger className="grid grid-cols-1 gap-y-8 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <div className="lg:col-span-8">
            <StaggerItem>
              <Eyebrow index={intro.index}>{intro.eyebrow}</Eyebrow>
            </StaggerItem>
            <StaggerItem>
              <h2 className="mt-6 font-serif text-display-lg text-balance sm:mt-8">
                <RichTitle value={intro.title} />
              </h2>
            </StaggerItem>
          </div>
          <StaggerItem className="flex flex-col items-stretch gap-6 sm:items-start lg:col-span-4 lg:pb-3">
            {intro.description ? (
              <p className="max-w-sm leading-relaxed text-pretty text-muted">{intro.description}</p>
            ) : null}
            <BookingButton
              link={booking}
              variant="accent"
              size="lg"
              className="w-full sm:w-auto"
              icon={<MessageCircle />}
            />
          </StaggerItem>
        </Stagger>

        {/* Informazioni: nessuna mappa né indirizzo, per scelta (arriva su WhatsApp alla conferma). */}
        <div className="mt-14 lg:mt-28">
          <Stagger className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            <StaggerItem className="flex">
              <InfoCard icon={Clock} title={hours.title}>
                <p className="font-serif text-[1.4rem] leading-tight sm:text-2xl">{hours.headline}</p>
                <dl className="mt-5 space-y-2.5 text-sm">
                  {hours.slots.map((slot) => (
                    <div key={slot.days} className="flex justify-between gap-6">
                      <dt className="text-muted">{slot.days}</dt>
                      <dd className="tabular-nums">{slot.time}</dd>
                    </div>
                  ))}
                </dl>
              </InfoCard>
            </StaggerItem>

            <StaggerItem className="flex">
              <InfoCard icon={Lock} title={privacy.title}>
                <p className="font-serif text-[1.4rem] leading-tight sm:text-2xl">{privacy.headline}</p>
                <p className="mt-4 text-sm leading-relaxed text-muted">{privacy.text}</p>
              </InfoCard>
            </StaggerItem>

            <StaggerItem className="flex sm:col-span-2 lg:col-span-1">
              <InfoCard icon={MessageCircle} title={quickContact.title}>
                <div className="flex flex-col gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:flex-col lg:items-stretch">
                  <p className="text-sm leading-relaxed text-muted sm:max-w-[16rem]">{quickContact.text}</p>
                  <BookingButton
                    link={quickContact.cta}
                    size="md"
                    className="w-full sm:w-auto"
                    icon={<MessageCircle />}
                  />
                </div>
              </InfoCard>
            </StaggerItem>
          </Stagger>
        </div>

        {/* Barra finale */}
        <div className="mt-16 flex flex-col items-center gap-4 border-t border-border pt-10 pb-[max(env(safe-area-inset-bottom),2.5rem)] text-center text-sm text-muted md:mt-24 md:flex-row md:justify-between md:text-left lg:mt-32">
          <Logo {...footer.logo} className="text-foreground" />
          <p className="text-pretty">{footer.copyright}</p>
          <nav aria-label={footer.navLabel} className="flex items-center gap-2">
            {footer.instagram ? (
              <a
                href={footer.instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                className="press-text press-underline inline-flex min-h-11 items-center px-3 hover:text-foreground"
              >
                {footer.instagram.label}
              </a>
            ) : null}
            <a
              href="#top"
              className="press-text press-underline group inline-flex min-h-11 items-center gap-2 px-3 hover:text-foreground"
            >
              {footer.backToTop}
              <ArrowUp
                aria-hidden
                className="size-3.5 transition-transform duration-500 ease-soft group-hover:-translate-y-0.5"
                strokeWidth={1.5}
              />
            </a>
          </nav>
        </div>
      </Container>

      <p
        aria-hidden
        className="pointer-events-none -mb-[0.2em] text-center font-serif text-[23vw] leading-[0.8] tracking-[-0.04em] whitespace-nowrap text-foreground/[0.045] select-none"
      >
        {footer.logo.text} <span className="italic">{footer.logo.accent}</span>
      </p>
    </footer>
  );
}

interface InfoCardProps {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

function InfoCard({ icon: Icon, title, children }: InfoCardProps) {
  return (
    <HoverCard lift={4} className="flex w-full">
      <div className="w-full rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <p className="mb-4 flex items-center gap-2.5 text-[11px] tracking-[0.22em] text-accent-ink uppercase sm:mb-5">
          <Icon aria-hidden className="size-4" strokeWidth={1.5} />
          {title}
        </p>
        {children}
      </div>
    </HoverCard>
  );
}
