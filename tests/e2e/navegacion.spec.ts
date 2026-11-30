import { expect, test } from '@playwright/test';

// Navegación de la Figura 1, ajustes que persisten (RF-13, HU-11) y respaldo con archivo dañado (RF-14).
test('navega por la barra, guarda ajustes y rechaza un respaldo dañado', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();
  await expect(page.getByRole('heading', { name: 'Aún no hay datos' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  // ADR-0022: la confirmación llega como mensaje fijo, no como texto que empuja los ajustes.
  const mensaje = page.locator('.mz-mensajes');
  await expect(mensaje).toHaveText('Cambio guardado. Se aplica a la siguiente sesión.');
  await expect(page.getByRole('status').filter({ hasText: 'Cambio guardado. Se aplica a la siguiente sesión.' })).toHaveCount(1);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'calma-oscuro');

  // Penpot «Cuenta»: el respaldo está en la propia cuenta.
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'roto.json', mimeType: 'application/json', buffer: Buffer.from('{"formato": ') });
  await expect(page.getByText('El archivo no es un respaldo de MemoZi o está dañado. No se cambió nada.')).toBeVisible();
  // El mensaje queda pegado a la barra inferior, sin taparla.
  const cajaMensaje = await mensaje.boundingBox();
  const cajaBarra = await page.getByRole('navigation', { name: 'Navegación principal' }).boundingBox();
  expect(cajaMensaje).not.toBeNull();
  expect(cajaBarra).not.toBeNull();
  if (cajaMensaje !== null && cajaBarra !== null) {
    expect(cajaMensaje.y + cajaMensaje.height).toBeLessThanOrEqual(cajaBarra.y + 1);
  }
});
