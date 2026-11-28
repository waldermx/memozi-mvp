import { expect, test } from '@playwright/test';
import { dibujarCaracter, medianasDe, sembrarSoloNueva, sembrarUnRepaso, trazarMal, abrirInicio } from './helpers';

// Recorrido de repaso (Figura 3): una palabra vencida, dibujada con sus trazos,
// termina con «bien», un resumen y el próximo repaso (HU-03, HU-04, HU-07).
test('repasa una palabra vencida, la califica desde los trazos y muestra el resumen', async ({ page }) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();

  await sembrarUnRepaso(page, '八');
  await page.reload();
  await expect(page.getByText('Repasos pendientes: 1')).toBeVisible();

  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByText('Repaso', { exact: true }).first()).toBeVisible();

  const medianas = await medianasDe(page, '八');
  const lienzo = page.locator('.lienzo');
  await dibujarCaracter(page, lienzo, medianas);

  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Palabras repasadas: 1')).toBeVisible();
  await expect(page.getByText('Aciertos a la primera: 1')).toBeVisible();
});

// HU-02: un trazo equivocado muestra el aviso ámbar; la palabra se califica «otra vez» en el resumen.
test('un trazo equivocado muestra el aviso ámbar', async ({ page }) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.locator('.lienzo')).toBeVisible();

  await trazarMal(page, page.locator('.lienzo'));
  await expect(page.getByText('Trazo equivocado. Inténtalo de nuevo.')).toBeVisible();
});

// HU-02, RF-04 y Tabla 6: una palabra nueva recorre las tres etapas y, sin errores en el lienzo, es «bien».
test('una palabra nueva recorre guía, contorno y lienzo', async ({ page }) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await expect(page.getByText('Palabras nuevas disponibles: 1')).toBeVisible();

  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  const lienzo = page.locator('.lienzo');
  const medianas = await medianasDe(page, '八');
  for (const etapa of ['Etapa 1: trazos de guía', 'Etapa 2: solo contorno', 'Etapa 3: lienzo en blanco']) {
    await expect(page.getByText(etapa)).toBeVisible();
    await dibujarCaracter(page, lienzo, medianas);
  }
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Palabras nuevas: 1')).toBeVisible();
  await expect(page.getByText('Aciertos a la primera: 1')).toBeVisible();
});
