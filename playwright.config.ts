import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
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
    { name: 'firefox-escritorio', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${String(PORT)} --strictPort`,
    url: `http://localhost:${String(PORT)}`,
    reuseExistingServer: process.env.CI === undefined,
    timeout: 180_000,
  },
});
