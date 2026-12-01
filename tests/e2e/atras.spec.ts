import { expect, test } from '@playwright/test';
import { abrirDiccionario, abrirInicio, sembrarSoloNueva } from './helpers';

// Pedido n.º 12 y HU-13 (ADR-0033): el Atrás del sistema no cierra la app a media sesión. Hace lo que
// la X o «Volver» de la pantalla. En la PWA llega como un paso atrás del historial.

test('Atrás en la sesión pregunta antes de salir, y «Continuar sesión» la conserva', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('img', { name: 'Paso 2 de 4: Trazos guía' })).toBeVisible();
  await page.goBack();
  const dialogo = page.getByRole('dialog', { name: '¿Seguro que quieres salir?' });
  await expect(dialogo).toBeVisible();
  // Atrás con el diálogo abierto lo cierra, como «Continuar sesión».
  await page.goBack();
  await expect(dialogo).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Paso 2 de 4: Trazos guía' })).toBeVisible();
  await page.goBack();
  await dialogo.getByRole('button', { name: 'Guardar y salir' }).click();
  await expect(page.getByRole('button', { name: 'Empezar sesión' })).toBeVisible();
});

test('Atrás en la ficha vuelve al diccionario, y desde otra pestaña vuelve a Inicio', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('searchbox', { name: /Buscar/ }).fill('baba');
  await page.getByRole('button', { name: '爸爸 bà ba, Nuevo' }).click();
  await expect(page.getByRole('heading', { name: 'bà ba' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Diccionario', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Empezar sesión' })).toBeVisible();
});
