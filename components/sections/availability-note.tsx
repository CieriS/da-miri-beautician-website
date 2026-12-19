import { CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Riga "disponibilità della settimana" da `data/disponibilita.json`.
 * Il testo arriva già filtrato al build: `null` (spenta o scaduta) non mostra nulla.
 */
export function AvailabilityNote({ text, className }: { text: string | null; className?: string }) {
  if (!text) return null;
  return (
    <p
      data-availability
      className={cn(
        "inline-flex items-start gap-2.5 rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-snug text-foreground",
        className,
      )}
    >
      <CalendarCheck aria-hidden className="mt-px size-4 shrink-0 stroke-[1.75] text-accent-ink" />
      <span>{text}</span>
    </p>
  );
}
