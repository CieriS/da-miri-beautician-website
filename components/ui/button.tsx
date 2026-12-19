"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import { hoverSpring, magnetOffset } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "accent" | "secondary";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icona decorativa (es. `<ArrowRight />`): trasla leggermente in hover. */
  icon?: ReactNode;
  /** Apre il link in una nuova scheda (WhatsApp, Maps, social). */
  external?: boolean;
  className?: string;
  ariaLabel?: string;
  onClick?: () => void;
  /** Segue leggermente il puntatore (max 8px). Solo puntatore preciso e senza "Riduci movimento". */
  magnetic?: boolean;
}

const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/** Vero solo su dispositivi con mouse/trackpad: su touch il magnete non esiste. */
function useFinePointer(enabled: boolean): boolean {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    if (!enabled || typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(FINE_POINTER);
    const update = () => setFine(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [enabled]);
  return fine;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-foreground text-background hover:bg-foreground/85",
  accent: "bg-accent text-accent-foreground hover:bg-accent/85",
  secondary:
    "border border-foreground/20 bg-transparent text-foreground hover:border-foreground/70 hover:bg-foreground/[0.03]",
};

/* Altezze minime di 44px (`sm`) e 48px (`md`, `lg`): target di tocco ≥44×44 (WCAG 2.5.5). */
const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-11 min-w-11 gap-2 px-4 text-[13px]",
  md: "h-12 gap-2.5 px-6 text-sm",
  lg: "h-12 gap-2 px-5 text-sm sm:h-14 sm:gap-3 sm:px-8 sm:text-[15px]",
};

export function Button({
  href,
  children,
  variant = "primary",
  size = "md",
  icon,
  external = false,
  className,
  ariaLabel,
  onClick,
  magnetic = false,
}: ButtonProps) {
  const reduceMotion = useReducedMotion();
  const fine = useFinePointer(magnetic);
  const magnetOn = magnetic && fine && !reduceMotion;
  const x = useSpring(useMotionValue(0), hoverSpring);
  const y = useSpring(useMotionValue(0), hoverSpring);

  const onPointerMove = (event: PointerEvent<HTMLAnchorElement>) => {
    const offset = magnetOffset({ x: event.clientX, y: event.clientY }, event.currentTarget.getBoundingClientRect());
    x.set(offset.x);
    y.set(offset.y);
  };
  const onPointerLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      whileHover={magnetOn ? undefined : { y: -2 }}
      style={magnetOn ? { x, y } : undefined}
      onPointerMove={magnetOn ? onPointerMove : undefined}
      onPointerLeave={magnetOn ? onPointerLeave : undefined}
      whileTap={{ scale: 0.97 }}
      transition={hoverSpring}
      className={cn(
        "group relative inline-flex shrink-0 items-center justify-center rounded-full font-medium tracking-[0.01em] whitespace-nowrap transition-colors duration-500 ease-soft",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
    >
      <span>{children}</span>
      {icon ? (
        <span
          aria-hidden
          className="inline-flex transition-transform duration-500 ease-soft group-hover:translate-x-1 [&_svg]:size-4 [&_svg]:stroke-[1.75]"
        >
          {icon}
        </span>
      ) : null}
    </motion.a>
  );
}
