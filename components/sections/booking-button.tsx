import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import type { BookingLink } from "@/lib/types";

type BookingButtonProps = Omit<ComponentProps<typeof Button>, "href" | "children" | "external"> & {
  link: BookingLink;
};

/**
 * CTA WhatsApp. Il wrapper porta `data-service` (punto unico letto dall'evento
 * analytics) senza toccare il layout: `display: contents`.
 */
export function BookingButton({ link, ...props }: BookingButtonProps) {
  return (
    <span data-service={link.service} className="contents">
      <Button href={link.href} external {...props}>
        {link.label}
      </Button>
    </span>
  );
}
