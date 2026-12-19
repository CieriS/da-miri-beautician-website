/**
 * Genera un link click-to-chat WhatsApp con messaggio precompilato.
 * Il numero può contenere spazi, "+" o trattini: restano solo le cifre.
 * @see https://faq.whatsapp.com/5913398998672934
 */
export function createWhatsAppLink(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  if (digits.length < 8) {
    throw new Error(
      `[data] Numero WhatsApp non valido ("${phoneNumber}"): usa il formato internazionale, es. 393471234567.`,
    );
  }
  const text = message.trim();
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}
