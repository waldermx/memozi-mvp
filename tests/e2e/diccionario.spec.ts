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

// HU-01 y Tabla 15, criterio 2: «Muestra las palabras organizadas en lecciones» (prueba de extremo
// a extremo de la lista). RF-15: también las de HSK 2 y 3.
test('lista las palabras de los tres niveles agrupadas por lección', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Diccionario' }).click();

  const lecciones = page.locator('.lecciones > details');
  await expect(lecciones).toHaveCount(15 + 15 + 30);
  const primera = lecciones.first();
  await expect(primera.locator('summary')).toHaveText('HSK 1 · Lección 1');
  await expect(primera.getByRole('button', { name: /爱 ài — amar; querer/ })).toBeVisible();
  await expect(primera.getByRole('listitem')).toHaveCount(10);

  const ultima = lecciones.last();
  await expect(ultima.locator('summary')).toHaveText('HSK 3 · Lección 30');
  await ultima.locator('summary').click();
  await expect(ultima.getByRole('listitem')).toHaveCount(8);
});
