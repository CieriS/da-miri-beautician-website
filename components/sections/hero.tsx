import { ArrowRight, MessageCircle } from "lucide-react";
import { AvailabilityNote } from "@/components/sections/availability-note";
import { BookingButton } from "@/components/sections/booking-button";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { GradedImage } from "@/components/ui/graded-image";
import { Eyebrow } from "@/components/ui/section-heading";
import { WordRise } from "@/components/ui/word-rise";
import type { HeroContent } from "@/lib/types";
import { cssVars } from "@/lib/utils";

/*
 * L'ingresso della hero è in puro CSS (`.hero-rise`): parte al primo paint, senza
 * attendere JavaScript, così su mobile e con rete lenta il testo è subito leggibile.
 * Il titolo entra parola per parola (`WordRise`), la foto "respira" (`.hero-breathe`).
 *
 * Mobile first: la foto apre la pagina a tutta larghezza (sotto l'header), poi titolo,
 * prezzi di partenza (dal listino) e il bottone WhatsApp, tutti nella prima schermata.
 * Il testo non sta mai sopra la foto: contrasti garantiti in chiaro e in scuro.
 */
/** `availability`: riga di data/disponibilita.json già filtrata al build (`null` = niente). */
export function Hero({ content, availability = null }: { content: HeroContent; availability?: string | null }) {
  const { eyebrow, title, subtitle, booking, secondaryCta, priceHooks, facts, image, portrait } = content;

  return (
    <section
      id="top"
      className="relative pt-0 pb-14 sm:pt-32 sm:pb-20 lg:flex lg:min-h-[100svh] lg:items-end lg:pt-32 lg:pb-14"
    >
      <Container className="grid grid-cols-1 gap-y-7 sm:gap-y-14 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-0">
        <div className="lg:col-span-7 lg:row-start-1 lg:self-end">
          <div className="hero-rise" style={cssVars({ "--i": 0 })}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>

          <h1 className="hero-title mt-4 font-serif text-display-xl text-balance sm:mt-8">
            <WordRise value={title} />
          </h1>

          <p
            className="hero-rise mt-4 max-w-[33rem] text-[1.0625rem] leading-relaxed text-pretty text-muted sm:mt-8 sm:text-lg"
            style={cssVars({ "--i": 2 })}
          >
            {subtitle}
          </p>

          {/* Prezzi di partenza: rispondono subito a "quanto costa?" e portano al listino. */}
          <ul className="hero-rise mt-5 flex flex-wrap gap-2 sm:mt-7" style={cssVars({ "--i": 2 })}>
            {priceHooks.map((hook) => (
              <li key={hook.href}>
                <a
                  href={hook.href}
                  className="press inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-sm hover:border-foreground/40 active:border-foreground/40"
                >
                  <span>{hook.label}</span>
                  <span className="text-muted">{hook.prefix}</span>
                  <span className="font-serif text-base text-accent-ink tabular-nums">{hook.price}</span>
                  <ArrowRight aria-hidden className="size-3.5 text-muted" />
                </a>
              </li>
            ))}
          </ul>

          <div
            data-booking-bar="after"
            className="hero-rise mt-6 flex flex-wrap items-center gap-2 sm:mt-10 sm:gap-3"
            style={cssVars({ "--i": 3 })}
          >
            <BookingButton link={booking} size="lg" className="flex-1 sm:flex-none" icon={<MessageCircle />} />
            {/* Su mobile "Come funziona" è nel menu: la prima schermata resta per prezzi e prenotazione. */}
            <span className="hidden sm:contents">
              <Button href={secondaryCta.href} size="lg" variant="secondary">
                {secondaryCta.label}
              </Button>
            </span>
          </div>

          {availability ? (
            <div className="hero-rise mt-4" style={cssVars({ "--i": 3 })}>
              <AvailabilityNote text={availability} />
            </div>
          ) : null}
        </div>

        {/* Immagine LCP: nessuna animazione d'ingresso; su touch riceve un riflesso leggero. */}
        <div className="hero-sheen hero-breathe relative order-first -mx-5 sm:order-none sm:mx-auto sm:mb-4 sm:w-full sm:max-w-md lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mb-0 lg:max-w-none">
          <GradedImage
            image={image}
            eager
            interactive
            sizes="(min-width: 1400px) 540px, (min-width: 1024px) 40vw, (min-width: 640px) 448px, 100vw"
            className="h-[40svh] min-h-60 w-full rounded-b-[2.25rem] sm:h-auto sm:aspect-[4/5] sm:rounded-t-full sm:rounded-b-3xl lg:aspect-auto lg:h-[calc(100svh-10rem)] lg:max-h-[56rem] lg:min-h-[34rem]"
          />

          {/* Su mobile la sfumatura in alto tiene leggibile l'header sopra la foto. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-background/85 to-transparent sm:hidden"
          />

          <figure
            className="hero-rise absolute -bottom-6 left-3 hidden sm:flex items-center gap-3 rounded-2xl border border-border bg-surface/95 p-2 pr-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.3)] backdrop-blur-md sm:left-6 sm:gap-4 sm:p-2.5 sm:pr-6 lg:bottom-10 lg:-left-16"
            style={cssVars({ "--i": 5 })}
          >
            <GradedImage image={portrait.image} sizes="64px" className="size-12 rounded-xl sm:size-14" />
            <figcaption>
              <p className="font-serif text-base leading-tight sm:text-lg">{portrait.name}</p>
              <p className="mt-0.5 text-xs text-muted">{portrait.caption}</p>
            </figcaption>
          </figure>
        </div>

        <dl
          className="hero-rise hidden grid-cols-3 gap-3 border-t sm:grid border-border pt-6 lg:col-span-7 lg:row-start-2 lg:mt-14 lg:max-w-xl"
          style={cssVars({ "--i": 4 })}
        >
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-[10px] tracking-[0.2em] text-muted uppercase sm:text-[11px]">
                {fact.label}
              </dt>
              <dd className="mt-2 font-serif text-[1.05rem] leading-tight sm:text-xl">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
