/** Value sent when a WhatsApp link carries no `data-service`. */
export const FALLBACK_SERVICE = "generale";

/** Event name recorded in Vercel Analytics for a WhatsApp click. */
export const WHATSAPP_EVENT = "whatsapp_click";

/** Vercel Analytics caps custom property values at 255 characters. */
const MAX_LENGTH = 255;

export function isWhatsAppHref(href: string | null | undefined): boolean {
  if (!href) return false;
  try {
    const { protocol, hostname } = new URL(href);
    return (
      (protocol === "https:" || protocol === "http:") &&
      (hostname === "wa.me" || hostname === "api.whatsapp.com")
    );
  } catch {
    return false;
  }
}

interface ServiceCarrier {
  dataset: { service?: string };
}

/**
 * Service name for the event: trimmed `data-service` of the link or of its nearest
 * ancestor (sections may put it on a wrapper), or the fallback.
 */
export function serviceFromLink(
  link: ServiceCarrier & { href: string; closest(selector: string): ServiceCarrier | null },
): string {
  const service = link.closest("[data-service]")?.dataset.service?.trim();
  return service ? service.slice(0, MAX_LENGTH) : FALLBACK_SERVICE;
}
