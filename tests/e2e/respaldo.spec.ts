import { expect, test } from '@playwright/test';
import { abrirInicio, sembrarHistorial } from './helpers';

// HU-12 y Tabla 7 (Exportar respaldo): «Cuenta → respaldo, o aviso tras 14 días sin respaldo»;
// «generar el archivo con el registro de repasos, los ajustes y la versión del formato; guardarlo».
const AVISO = 'Hace más de 14 días que no exportas un respaldo.';

test('tras 14 días sin respaldo avisa en Inicio y en Cuenta, y exportar descarga el archivo y quita el aviso', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [{ wordId: '爱', diasAtras: 20, grade: 'good' }, { wordId: '八', diasAtras: 2, grade: 'good' }]);
  await page.reload();

  const inicio = page.locator('.mz-inicio');
  await expect(inicio.getByText(AVISO)).toBeVisible();

  // El aviso de Inicio es una entrada al respaldo: exporta desde ahí mismo.
  const descarga = page.waitForEvent('download');
  await inicio.getByRole('button', { name: 'Exportar respaldo' }).click();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toMatch(/^memozi-respaldo-\d{4}-\d{2}-\d{2}\.json$/);
  const texto = await (await archivo.createReadStream()).toArray();
  const respaldo = JSON.parse(Buffer.concat(texto as Buffer[]).toString('utf8')) as { format: string; version: number; reviews: unknown[]; settings: unknown };
  expect(respaldo.format).toBe('memozi-respaldo');
  expect(respaldo.version).toBe(2);
  expect(respaldo.reviews).toHaveLength(2);
  expect(respaldo.settings).toBeTruthy();

  // ADR-0022: la confirmación es un mensaje que se retira solo.
  await expect(page.getByText(/^Respaldo exportado/)).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await expect(page.getByRole('button', { name: 'Exportar datos' })).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);
});

test('con repasos de los últimos 14 días y sin respaldo todavía no avisa', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [{ wordId: '爱', diasAtras: 10, grade: 'good' }]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await expect(page.getByRole('button', { name: 'Exportar datos' })).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);
});

test('exportar desde Cuenta descarga el archivo y lo confirma', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [{ wordId: '爱', diasAtras: 30, grade: 'good' }]);
  await page.reload();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await expect(page.getByText(AVISO)).toBeVisible();

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar datos' }).click();
  expect((await descarga).suggestedFilename()).toMatch(/^memozi-respaldo-.*\.json$/);
  await expect(page.getByText(/^Respaldo exportado/)).toBeVisible();
  await expect(page.getByText(AVISO)).toHaveCount(0);
});
