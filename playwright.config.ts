import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  // HU-14: la latencia es una medición documentada, no una regresión; se corre a pedido con
  // `npm run medir:latencia` (decisión del autor, sprint 4).
  testIgnore: process.env['MEDIR_LATENCIA'] === '1' ? [] : ['**/latencia.spec.ts'],
  timeout: 90_000,
  // Cada prueba abre su propio contexto (IndexedDB aparte), así que pueden correr en paralelo
  // también dentro de un archivo. Un worker por núcleo: en el i5 de 4 núcleos, 6,6 → 4,7 min.
  fullyParallel: true,
  workers: '100%',
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${String(PORT)}`,
    trace: 'retain-on-failure',
    locale: 'es-MX',
  },
  projects: [
    { name: 'chromium-escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'chromium-android', use: { ...devices['Pixel 7'] } },
    // Con la suite completa en paralelo, Firefox a veces cierra la página durante axe («Page crashed»);
    // sola, la misma prueba pasa 6 de 6. Un reintento, que Playwright reporta como «flaky», no lo oculta.
    { name: 'firefox-escritorio', use: { ...devices['Desktop Firefox'] }, retries: 1 },
  ],
  webServer: {
    // ADR-0030: la «versión nueva» del service worker para actualizacion.spec.ts.
    command: `npm run build && node scripts/e2e/version-nueva.mjs && npx vite preview --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: process.env.CI === undefined,
    timeout: 180_000,
  },
});
