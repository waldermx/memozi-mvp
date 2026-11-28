import { expect, test } from '@playwright/test';
import { abrirInicio } from './helpers';

// HU-10: buscar por carácter, pinyin sin tonos o español, y abrir la ficha con el orden de los trazos.
test('busca por pinyin sin tonos y abre la ficha de la palabra', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Diccionario' }).click();

  await page.getByRole('searchbox', { name: 'Buscar por carácter, pinyin o español' }).fill('baba');
  await expect(page.getByRole('button', { name: /爸爸/ })).toBeVisible();

  await page.getByRole('button', { name: /爸爸/ }).click();
  await expect(page.getByText('papá')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver orden de los trazos' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver al diccionario' }).click();

  await page.getByRole('searchbox', { name: 'Buscar por carácter, pinyin o español' }).fill('zzz');
  await expect(page.getByText('Sin resultados. Prueba sin tonos o en español.')).toBeVisible();
});
