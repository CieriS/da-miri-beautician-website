"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { ArrowUpRight, Menu, MessageCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BookingButton } from "@/components/sections/booking-button";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { EASE_SOFT, hoverSpring, tapPress } from "@/lib/motion";
import type { NavigationContent } from "@/lib/types";
import { cn, cssVars } from "@/lib/utils";

export function Header({ content }: { content: NavigationContent }) {
  const { links, labels, logo, booking, mobileBooking } = content;
  const { scrollY } = useScroll();
  const reduceMotion = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-700 ease-soft",
        menuOpen && "border-border bg-background",
        !menuOpen && scrolled && "border-border bg-background/80 backdrop-blur-xl",
        !menuOpen && !scrolled && "border-transparent bg-transparent",
      )}
    >
      {/* Altezze minime e nav che va a capo: con il testo ingrandito l'header cresce invece di sporgere. */}
      <Container className="flex min-h-16 items-center justify-between gap-3 lg:min-h-20">
        <Logo {...logo} />

        <nav aria-label={labels.mainNav} className="hidden min-w-0 md:block">
          <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-1 lg:gap-x-9">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="press-text relative text-[13px] tracking-[0.02em] text-muted after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-500 after:ease-soft hover:text-foreground hover:after:scale-x-100 active:after:scale-x-100 active:after:duration-75 motion-reduce:after:transition-none"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle label={labels.themeToggle} />
          {/* Su mobile la prenotazione vive nella barra fissa in basso e nel menu. */}
          <div className="hidden md:block">
            <BookingButton link={booking} size="sm" icon={<ArrowUpRight />} />
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? labels.closeMenu : labels.openMenu}
            className="press inline-flex size-[44px] shrink-0 items-center justify-center rounded-full border border-border transition-colors active:bg-foreground/5 md:hidden"
          >
            {menuOpen ? (
              <X aria-hidden className="size-[1.1rem]" strokeWidth={1.5} />
            ) : (
              <Menu aria-hidden className="size-[1.1rem]" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE_SOFT }}
            className="fixed inset-x-0 top-16 bottom-0 flex flex-col overflow-y-auto overscroll-contain bg-background md:hidden"
          >
            <Container className="flex flex-1 flex-col">
              <nav aria-label={labels.mobileNav}>
                <ul className="flex flex-col pt-2">
                  {links.map((link, index) => (
                    <li
                      key={link.href}
                      className="menu-rise border-b border-border"
                      style={cssVars({ "--i": index })}
                    >
                      {/* `whileTap` e non `.press`: qui Chromium perde `:active` appena parte la scala
                       * CSS, e un tocco breve non si vedeva affatto (issue #21). */}
                      <motion.a
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        whileTap={tapPress(0.97, reduceMotion)}
                        transition={hoverSpring}
                        className="flex min-h-18 items-center justify-between py-3 font-serif text-[2.25rem] leading-none transition-colors duration-500 ease-soft active:text-accent-ink active:duration-75 motion-reduce:transition-none"
                      >
                        {link.label}
                        <span className="font-sans text-xs text-muted">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </motion.a>
                    </li>
                  ))}
                </ul>
              </nav>

              <div
                className="menu-rise mt-auto pt-10 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
                style={cssVars({ "--i": links.length })}
              >
                <BookingButton link={mobileBooking} size="lg" className="w-full" icon={<MessageCircle />} />
              </div>
            </Container>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
