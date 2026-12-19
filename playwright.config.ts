import { defineConfig, devices } from "@playwright/test";

// Porta dedicata: `reuseExistingServer` altrimenti testerebbe qualunque server già acceso su 3000.
const PORT = Number(process.env.PORT ?? 3107);
const BASE_URL = `http://localhost:${PORT}`;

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
  projects: [{ name: "mobile-375", use: { ...devices["iPhone 13 Mini"], viewport: { width: 375, height: 812 }, browserName: "chromium" } }],
  // La build di produzione, come la serve Vercel.
  webServer: {
    command: `bun run build && bunx next start --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
