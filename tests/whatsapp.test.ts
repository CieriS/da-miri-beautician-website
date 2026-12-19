import { describe, expect, test } from "bun:test";
import { createWhatsAppLink } from "@/lib/whatsapp";

describe("createWhatsAppLink", () => {
  test("tiene solo le cifre del numero", () => {
    expect(createWhatsAppLink("+39 347-123 4567", "Ciao")).toBe("https://wa.me/393471234567?text=Ciao");
  });

  test("codifica spazi, accenti, due punti e caratteri riservati", () => {
    const link = createWhatsAppLink("393471234567", "Vorrei: gamba & inguine? Disponibilità #1");
    const text = new URL(link).searchParams.get("text");
    expect(text).toBe("Vorrei: gamba & inguine? Disponibilità #1");
    expect(link).not.toContain(" ");
  });

  test("messaggio vuoto o di soli spazi: link senza testo", () => {
    expect(createWhatsAppLink("393471234567", "   ")).toBe("https://wa.me/393471234567");
  });

  test.each(["", "abc", "+39 12"])("rifiuta il numero %p", (number) => {
    expect(() => createWhatsAppLink(number, "Ciao")).toThrow(/Numero WhatsApp non valido/);
  });
});
