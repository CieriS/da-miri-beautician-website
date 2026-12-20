import { defineConfig, devices } from "@playwright/test";

// Porta dedicata: `reuseExistingServer` altrimenti testerebbe qualunque server già acceso su 3000.
const PORT = Number(process.env.PORT ?? 3107);
const BASE_URL = `http://localhost:${PORT}`;
/* Secondo server con un "oggi" finto nel futuro: la riga di disponibilità risulta scaduta. */
const EXPIRED_PORT = Number(process.env.EXPIRED_PORT ?? 3117);
export const EXPIRED_URL = `http://localhost:${EXPIRED_PORT}`;

const PHONE = { ...devices["iPhone 13 Mini"], viewport: { width: 375, height: 812 } };

export default defineConfig({
  testDir: "./e2e",
  // `.e2e.ts` e non `.spec.ts`: `bun test` prenderebbe gli spec come test unitari.
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    reducedMotion: "reduce",
  },
  // Mobile first: 375px è il telefono di riferimento del piano.
  projects: [
    { name: "mobile-375", use: { ...PHONE, browserName: "chromium" } },
    // Motore di Safari, solo per gesti e animazioni: lì i browser si comportano diversamente.
    { name: "mobile-375-webkit", testMatch: "**/button-motion.e2e.ts", use: { ...PHONE, browserName: "webkit" } },
  ],
  // La build di produzione, come la serve Vercel.
  webServer: [
    {
      command: `bun run build && bunx next start --port ${PORT}`,
      url: BASE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      // `next dev` scrive in `.next/dev`, quindi non si scontra con la build qui sopra.
      command: `bunx next dev --port ${EXPIRED_PORT}`,
      url: EXPIRED_URL,
      env: { DISPONIBILITA_OGGI: "2099-01-01" },
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
