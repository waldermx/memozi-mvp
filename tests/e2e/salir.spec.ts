import { expect, test } from '@playwright/test';
import { abrirInicio, sembrarSoloNuevas } from './helpers';

// Pedido n.º 12 del autor: al tocar la X de la sesión se pregunta si de verdad quiere salir, con las
// palabras que faltan. «Continuar sesión» es el predeterminado y también responde a Escape.

test('la X pide confirmación; Escape y «Continuar sesión» siguen, «Guardar y salir» sale', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNuevas(page, ['八', '爱']);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();

  const dialogo = page.getByRole('dialog', { name: '¿Seguro que quieres salir?' });
  await expect(dialogo.getByText('Te quedan solo 2 repasos')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Continuar sesión' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Empezar a trazar' })).toBeVisible();

  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Continuar sesión' }).click();
  await expect(page.locator('.mz-lienzo').first()).toBeVisible();

  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Guardar y salir' }).click();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
});

test('con una sola palabra pendiente, el aviso va en singular', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNuevas(page, ['八']);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await expect(page.getByText('Te queda solo 1 repaso')).toBeVisible();
});
