import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarUnRepaso } from './helpers';

// RNF-01 y HU-06: tras la primera carga, el recorrido funciona en modo avión.
// RNF-05: ninguna petición sale del propio origen.
test('la aplicación funciona sin conexión después de la primera carga', async ({ page, context, baseURL }) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();

  await page.getByRole('button', { name: 'Ver el diccionario' }).click();
  await expect(page.getByText('HSK 1 · Lección 15')).toBeVisible();
  expect(page.url().startsWith(baseURL ?? '')).toBe(true);
});

test('ninguna petición de red sale del propio origen (privacidad)', async ({ page, baseURL }) => {
  const origen = new URL(baseURL ?? 'http://localhost');
  const externas: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.origin !== origen.origin && !url.protocol.startsWith('data') && !url.protocol.startsWith('blob')) {
      externas.push(req.url());
    }
  });

  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver el diccionario' }).click();
  await expect(page.getByText('HSK 1 · Lección 1', { exact: true })).toBeVisible();

  expect(externas).toEqual([]);
});

/** Espera a que el service worker controle la página (tras la primera carga). */
async function controladaPorElServiceWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });
}

// HU-06, RF-07 y RNF-01: «Tras la primera carga, el recorrido completo funciona en modo avión»:
// estudiar, calificar, ver el resumen y los avances, y que el progreso siga ahí al reabrir (HU-05).
test('el recorrido completo funciona sin conexión: sesión, resumen, avances y reapertura', async ({ page, context }) => {
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await controladaPorElServiceWorker(page);
  const medianas = await medianasDe(page, '八');

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('1 repaso pendiente', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Volver al inicio' }).click();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();
  await expect(page.getByText('Todavía no hay repasos registrados.')).toHaveCount(0);

  // HU-05: al reabrir sin conexión, el repaso sigue guardado.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
});

// HU-06: «La PWA puede instalarse en Android y en computadora». Chromium expone sus criterios de
// instalación por el protocolo de depuración; Firefox de escritorio no instala PWA.
test('la PWA cumple los criterios de instalación de Chromium', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Solo Chromium informa los criterios de instalación');
  await abrirInicio(page);
  await controladaPorElServiceWorker(page);
  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = (await cdp.send('Page.getInstallabilityErrors')) as { installabilityErrors: unknown[] };
  expect(installabilityErrors).toEqual([]);
  const manifiesto = (await cdp.send('Page.getAppManifest')) as { errors: unknown[] };
  expect(manifiesto.errors).toEqual([]);
});

// RNF-11 y ADR-0027: la política de seguridad no bloquea nada de la propia aplicación durante una
// sesión completa (si bloqueara algo, la política estaría mal o la app cargaría algo de fuera).
test('una sesión completa no provoca violaciones de la política de seguridad', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => { w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`); });
  });
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Diccionario' }).click();
  await page.getByRole('button', { name: 'Seguir escribiendo' }).click();
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
  const politica = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(politica).toContain("default-src 'self'");
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
});
