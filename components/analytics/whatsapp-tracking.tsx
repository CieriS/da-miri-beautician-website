"use client";

import { track } from "@vercel/analytics";
import { useEffect } from "react";
import { WHATSAPP_EVENT, isWhatsAppHref, serviceFromLink } from "./whatsapp-service";

/**
 * One delegated listener for every WhatsApp link on the page: sections only
 * add `data-service` to their links, without importing analytics code.
 */
export function WhatsAppTracking() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || !isWhatsAppHref(link.href)) return;
      track(WHATSAPP_EVENT, { service: serviceFromLink(link) });
    }
    // Capture phase: runs even if a handler stops propagation.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
