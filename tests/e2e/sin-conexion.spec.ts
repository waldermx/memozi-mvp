import { expect, test } from '@playwright/test';
import { abrirInicio } from './helpers';

// RNF-01 y HU-06: tras la primera carga, el recorrido funciona en modo avión.
// RNF-05: ninguna petición sale del propio origen.
test('la aplicación funciona sin conexión después de la primera carga', async ({ page, context, baseURL }) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();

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
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver el diccionario' }).click();
  await expect(page.getByText('HSK 1 · Lección 1', { exact: true })).toBeVisible();

  expect(externas).toEqual([]);
});
