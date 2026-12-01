import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio } from './helpers';

// ADR-0041 (revisa el ADR-0037): HSK 4 a 6 vienen desde la instalación. La precaché lleva las palabras
// y los trazos de los seis niveles y el audio de HSK 1 a 3; el de HSK 4 a 6 se guarda la primera vez
// que suena. Ya no hay descarga por nivel.

async function controladaPorElServiceWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });
}

test('la precaché lleva palabras y trazos de HSK 1 a 6, pero no el audio de HSK 4 a 6', async ({ request }) => {
  const sw = await (await request.get('/sw.js')).text();
  for (const nivel of [1, 2, 3, 4, 5, 6]) {
    expect(sw).toContain(`content/hsk${String(nivel)}/palabras.json`);
    expect(sw).toContain(`content/hsk${String(nivel)}/caracteres.json`);
  }
  expect(sw).toMatch(/content\/hsk3\/audio\/\d+\.mp3/);
  expect(sw).not.toMatch(/content\/hsk[456]\/audio\/\d+\.mp3/);
});

test('Ajustes ya no ofrece descargar niveles', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Más niveles' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Descargar HSK/ })).toHaveCount(0);
});

test('sin conexión, el diccionario abre una palabra de HSK 6 con sus trazos', async ({ page, context }) => {
  await abrirInicio(page);
  await controladaPorElServiceWorker(page);
  await context.setOffline(true);
  await page.reload();
  await abrirDiccionario(page);
  const filtros = page.getByRole('group', { name: 'Filtros' });
  await filtros.getByRole('button', { name: 'HSK 1' }).click();
  await filtros.getByRole('button', { name: 'HSK 6' }).click();
  const primera = page.locator('section.mz-leccion').first();
  await expect(primera.getByRole('heading')).toHaveText('HSK 6 · Lección 1');
  await primera.getByRole('listitem').first().getByRole('button').click();
  await expect(page.getByRole('button', { name: 'Ver trazos' })).toBeVisible();
  await context.setOffline(false);
});

test('la grabación de una palabra de HSK 4 se guarda al sonar y vuelve a sonar sin conexión', async ({ page, context, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox de Playwright no reproduce mp3 sin códecs propietarios');
  await abrirInicio(page);
  await controladaPorElServiceWorker(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Diccionario' }).click();
  // La búsqueda respeta los filtros de nivel, que empiezan en HSK 1.
  await page.getByRole('group', { name: 'Filtros' }).getByRole('button', { name: 'HSK 4' }).click();
  await page.getByRole('searchbox').fill('爱情');
  await page.getByRole('button', { name: /^爱情 ài ?qíng/ }).click();
  await page.getByRole('button', { name: 'Escuchar la pronunciación' }).click();
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('memozi-audio')).keys()).map((r) => new URL(r.url).pathname)))
    .toEqual([expect.stringMatching(/^\/content\/hsk4\/audio\/\d+\.mp3$/)]);

  await context.setOffline(true);
  const [url] = await page.evaluate(async () => (await (await caches.open('memozi-audio')).keys()).map((r) => r.url));
  const respuesta = await page.evaluate(async (u) => (await fetch(u ?? '')).status, url);
  expect(respuesta).toBe(200);
  await context.setOffline(false);
});
