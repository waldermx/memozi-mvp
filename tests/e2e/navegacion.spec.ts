import { expect, test } from '@playwright/test';
import { dibujarCaracter, medianasDe } from './helpers';

// HU-08: primer uso con bienvenida, ritmo y práctica guiada con 一 (sin cuenta).
test('el primer uso guía al estudiante hasta una práctica con 一', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bienvenida a MemoZi' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Estándar' }).click();
  await page.getByRole('button', { name: 'Empezar a estudiar' }).click();
  await expect(page.getByText('Etapa 1: trazos de guía')).toBeVisible();

  const lienzo = page.locator('.lienzo');
  const medianas = await medianasDe(page, '一');
  for (const etapa of ['Etapa 1: trazos de guía', 'Etapa 2: solo contorno', 'Etapa 3: lienzo en blanco']) {
    await expect(page.getByText(etapa)).toBeVisible();
    await dibujarCaracter(page, lienzo, medianas);
  }
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 20_000 });
});

// Navegación de la Figura 1, ajustes que persisten (RF-13, HU-11) y respaldo con archivo dañado (RF-14).
test('navega por la barra, guarda ajustes y rechaza un respaldo dañado', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Omitir' }).click();
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();
  await expect(page.getByText('Palabras de HSK 1 a 3: 595')).toBeVisible();

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByLabel('Calma oscuro').check();
  await expect(page.getByText('Cambio guardado. Se aplica a la siguiente sesión.')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'calma-oscuro');

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: 'Respaldo' }).click();
  await page.locator('input[type=file]').setInputFiles({ name: 'roto.json', mimeType: 'application/json', buffer: Buffer.from('{"formato": ') });
  await expect(page.getByText('El archivo no es un respaldo de MemoZi o está dañado. No se cambió nada.')).toBeVisible();
});
