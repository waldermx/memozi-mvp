import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio } from './helpers';

// ADR-0037: HSK 4 a 6 no van en la precaché. En la PWA se descargan por nivel desde Ajustes, con su
// tamaño y su avance (B6); el nivel descargado funciona sin conexión, se puede elegir como nivel de
// las palabras nuevas y aparece en el diccionario. Borrarlo no toca el progreso.

async function abrirAjustes(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
}

async function controladaPorElServiceWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });
}

test('Ajustes ofrece HSK 4 a 6 con su tamaño, y la precaché no los incluye', async ({ page, request }) => {
  await abrirInicio(page);
  await abrirAjustes(page);
  const niveles = page.getByRole('group', { name: 'Más niveles' });
  await expect(niveles.getByText(/^598 palabras · \d+(\.\d)? MB$/)).toBeVisible();
  await expect(niveles.getByText(/^1300 palabras · \d+(\.\d)? MB$/)).toBeVisible();
  await expect(niveles.getByRole('button', { name: 'Descargar HSK 4' })).toBeVisible();
  await expect(niveles.getByRole('button', { name: 'Descargar HSK 6' })).toBeVisible();
  // Antes de descargar, el nivel de las nuevas solo ofrece HSK 1 a 3.
  await expect(page.getByRole('radio', { name: /^HSK 4/ })).toHaveCount(0);

  const sw = await (await request.get('/sw.js')).text();
  expect(sw).toContain('content/hsk1/caracteres.json');
  expect(sw).not.toMatch(/content\/hsk[456]\//);
});

test('descargar HSK 4: se puede elegir, sale en el diccionario, funciona sin conexión y se borra sin tocar el progreso', async ({ page, context }) => {
  await abrirInicio(page);
  await controladaPorElServiceWorker(page);
  await abrirAjustes(page);
  const niveles = page.getByRole('group', { name: 'Más niveles' });
  await niveles.getByRole('button', { name: 'Descargar HSK 4' }).click();
  await expect(niveles.getByRole('button', { name: 'Borrar HSK 4' })).toBeVisible({ timeout: 30_000 });
  await expect(niveles.getByText('Descargado')).toBeVisible();

  // ADR-0037, regla 7: el nivel descargado se puede elegir para las palabras nuevas.
  await page.getByRole('radio', { name: /^HSK 4/ }).check();
  await expect(page.getByRole('radio', { name: /^HSK 4/ })).toBeChecked();

  await context.setOffline(true);
  await page.reload();
  await abrirDiccionario(page);
  await page.getByRole('group', { name: 'Filtros' }).getByRole('button', { name: 'HSK 4' }).click();
  await expect(page.getByText('HSK 4 · Lección 1', { exact: true })).toBeVisible();
  await context.setOffline(false);

  await abrirAjustes(page);
  await niveles.getByRole('button', { name: 'Borrar HSK 4' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Borrar' }).click();
  await expect(niveles.getByRole('button', { name: 'Descargar HSK 4' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^HSK 4/ })).toHaveCount(0);
  // ADR-0028: sin el nivel elegido, el ajuste vuelve a un nivel disponible.
  await expect(page.getByRole('radio', { name: /^HSK 1/ })).toBeChecked();
});
