import { ArrowUpRight, Clock } from "lucide-react";
import { BookingButton } from "@/components/sections/booking-button";
import { priceText } from "@/lib/format";
import type { Massage, MassagesContent } from "@/lib/types";

interface ServiceCardProps {
  massage: Massage;
  index: number;
  labels: MassagesContent["labels"];
}

/** Card di un massaggio (da tablet in su): durate e prezzi sempre visibili, una sola CTA. */
export function ServiceCard({ massage, index, labels }: ServiceCardProps) {
  return (
    <article className="flex w-full flex-col rounded-3xl border border-border bg-background p-7 sm:p-8">
      <span className="font-serif text-sm text-muted italic">{String(index + 1).padStart(2, "0")}</span>

      <div className="mt-10">
        <p className="text-[11px] tracking-[0.22em] text-accent-ink uppercase">{massage.tagline}</p>
        <h3 className="mt-3 font-serif text-[2rem] leading-[1.05] text-balance">{massage.name}</h3>
      </div>

      <p className="mt-6 leading-relaxed text-pretty text-muted">{massage.description}</p>

      <ul className="mt-6 space-y-2.5 text-sm">
        {massage.details.map((detail) => (
          <li key={detail} className="flex items-start gap-3">
            <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
            {detail}
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <VariantPrices massage={massage} labels={labels} />
        <BookingButton
          link={massage.booking}
          size="md"
          className="mt-6 w-full"
          ariaLabel={`${massage.booking.label} (${labels.whatsappHint})`}
          icon={<ArrowUpRight />}
        />
      </div>
    </article>
  );
}

/** Durate e prezzi come lista di definizioni: letti bene anche dagli screen reader. */
export function VariantPrices({ massage, labels }: Omit<ServiceCardProps, "index">) {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {massage.variants.map((variant) => (
        <div key={variant.duration} className="flex min-h-11 items-center justify-between gap-4 py-2">
          <dt className="flex items-center gap-2 text-sm text-muted">
            <Clock aria-hidden className="size-3.5" strokeWidth={1.5} />
            {variant.duration}
          </dt>
          <dd className="font-serif text-2xl leading-none tabular-nums">
            {priceText(variant.price, labels.priceFromShort)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
