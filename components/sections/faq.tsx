import { Plus } from "lucide-react";
import { AnimatedDetails } from "@/components/ui/animated-details";
import type { FaqItem } from "@/lib/types";

/** FAQ con `<details>` nativi, animati in altezza: nome, ruolo e stato accessibili senza JavaScript. */
export function Faq({ title, items }: { title: string; items: FaqItem[] }) {
  return (
    <div>
      <h3 className="font-serif text-3xl leading-tight">{title}</h3>
      <div className="mt-6 border-t border-border">
        {items.map((item) => (
          <AnimatedDetails key={item.id} className="group border-b border-border">
            <summary className="press press-soft flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 active:bg-foreground/[0.05] [&::-webkit-details-marker]:hidden">
              <span className="font-medium text-pretty">{item.question}</span>
              <Plus
                aria-hidden
                className="size-4 shrink-0 transition-transform duration-500 ease-soft group-expanded:rotate-45"
                strokeWidth={1.5}
              />
            </summary>
            <p className="expand-body pb-5 leading-relaxed text-pretty text-muted">{item.answer}</p>
          </AnimatedDetails>
        ))}
      </div>
    </div>
  );
}
