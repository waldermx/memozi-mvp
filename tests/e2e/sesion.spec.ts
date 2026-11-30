import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNueva, sembrarUnRepaso, trazarMal } from './helpers';

async function empezarRepasoDe(page: Page, palabra: string): Promise<void> {
  await abrirInicio(page);
  await sembrarUnRepaso(page, palabra);
  await page.reload();
  await expect(page.getByText('Repasos pendientes: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.locator('.mz-lienzo__escritura svg')).toBeVisible();
}

// Recorrido de repaso (Figura 3): una palabra vencida, dibujada con sus trazos,
// termina con «bien», un resumen y el próximo repaso (HU-03, HU-04, HU-07).
test('repasa una palabra vencida, la califica desde los trazos y muestra el resumen', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  // HU-04: el repaso muestra pinyin y significado, no el carácter; se escribe de memoria.
  await expect(page.getByText('bā', { exact: true })).toBeVisible();
  await expect(page.locator('.mz-consigna__hanzi')).toHaveCount(0);
  await expect(page.getByText('De memoria', { exact: true })).toBeVisible();

  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Palabras repasadas: 1')).toBeVisible();
  await expect(page.getByText('Aciertos a la primera: 1')).toBeVisible();
});

// HU-02 y ADR-0022: un trazo equivocado sale como mensaje fijo abajo al centro, sin mover el lienzo.
test('un trazo equivocado muestra el mensaje abajo sin mover el diseño', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const lienzo = lienzoDe(page);
  const antes = await lienzo.boundingBox();
  await trazarMal(page, lienzo);

  const mensaje = page.getByRole('status').filter({ hasText: 'Ese trazo no coincide. Inténtalo otra vez.' });
  await expect(mensaje).toBeVisible();
  // Una sola región role=status para los mensajes, fija: no entra en el flujo de la página.
  await expect(page.locator('.mz-mensajes')).toHaveCount(1);
  await expect(mensaje).toHaveCSS('position', 'fixed');
  // HU-02: el aviso es ámbar (fondo y borde de error del tema) y lleva el ícono de alerta.
  const ambar = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const probe = document.createElement('span');
    probe.style.color = css.getPropertyValue('--mz-error-bg');
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });
  await expect(mensaje).toHaveCSS('background-color', ambar);
  await expect(mensaje.locator('svg.mz-icono')).toBeVisible();

  const caja = await mensaje.boundingBox();
  const vista = page.viewportSize();
  expect(caja).not.toBeNull();
  expect(vista).not.toBeNull();
  if (caja !== null && vista !== null) {
    expect(Math.abs(caja.x + caja.width / 2 - vista.width / 2)).toBeLessThan(2);
    expect(caja.y).toBeGreaterThan(vista.height / 2);
  }
  expect(await lienzo.boundingBox()).toEqual(antes);
});

// HU-02: la pista aparece después de tres errores, no antes (la especificación manda sobre Penpot).
test('la pista aparece al tercer error del mismo trazo', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const lienzo = lienzoDe(page);
  await trazarMal(page, lienzo);
  await trazarMal(page, lienzo);
  await expect(page.getByText('Pista: el siguiente trazo')).toHaveCount(0);
  await trazarMal(page, lienzo);
  await expect(page.getByText('Pista: el siguiente trazo')).toBeVisible();
});

// ADR-0021: en la etapa evaluada, ver la animación cuenta como pista y la palabra no es «bien».
test('ver trazos durante el repaso cuenta como pista', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  await page.getByRole('button', { name: 'Ver trazos' }).click();
  // El cuestionario se reanuda cuando termina la animación.
  const medianas = await medianasDe(page, '八');
  await dibujarCaracter(page, lienzoDe(page), medianas);
  // Con pista no es «bien»: la palabra vuelve a la cola de la sesión (Figura 3).
  await expect(page.getByRole('progressbar', { name: 'Palabra 2 de 2' })).toBeVisible({ timeout: 15_000 });
  // ADR-0018: tras el fallo la palabra baja a «contorno» y luego se escribe en blanco.
  await expect(page.getByRole('img', { name: 'Paso 1 de 1: Contorno' })).toBeVisible();
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('img', { name: 'Paso 1 de 1: De memoria' })).toBeVisible();
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Aciertos a la primera: 0')).toBeVisible();
});

// ADR-0021: Deshacer retrocede un trazo; sin errores la palabra sigue siendo «bien».
test('deshacer retrocede un trazo y permite rehacerlo', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const medianas = await medianasDe(page, '八');
  await dibujarCaracter(page, lienzoDe(page), medianas, 8, 0, 1);
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText('Aciertos a la primera: 1')).toBeVisible();
});

// ADR-0021: Pinyin oculta y muestra el pinyin de la consigna.
test('el botón Pinyin oculta y muestra el pinyin', async ({ page }) => {
  await empezarRepasoDe(page, '八');
  const boton = page.getByRole('button', { name: 'Pinyin' });
  await expect(boton).toHaveAttribute('aria-pressed', 'true');
  await boton.click();
  await expect(boton).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByText('bā', { exact: true })).toBeHidden();
});

// HU-02, RF-04, Tabla 6 y ADR-0021: presentación y tres etapas; sin errores en el lienzo, «bien».
test('una palabra nueva pasa por la presentación, guía, contorno y lienzo en blanco', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await expect(page.getByText('Palabras nuevas disponibles: 1')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();

  await expect(page.getByRole('img', { name: 'Paso 1 de 4: Presentación' })).toBeVisible();
  await expect(page.getByRole('listitem', { name: '八, trazo 2 de 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();

  const medianas = await medianasDe(page, '八');
  for (const [i, etapa] of ['Trazos guía', 'Contorno', 'En blanco'].entries()) {
    await expect(page.getByRole('img', { name: `Paso ${String(i + 2)} de 4: ${etapa}` })).toBeVisible();
    await dibujarCaracter(page, lienzoDe(page), medianas);
  }
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Palabras nuevas: 1')).toBeVisible();
  await expect(page.getByText('Aciertos a la primera: 1')).toBeVisible();
});
