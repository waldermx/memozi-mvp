import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, lienzoDe, sembrarUnRepaso, trazarMal } from './helpers';

/**
 * ADR-0022: el mensaje es fijo y opaco, así que tiene que caber y no tapar la navegación en los
 * tamaños de pantalla con los que se prueban las aplicaciones: móviles pequeños y grandes, tableta,
 * portátil y escritorio. Se recorren todos dentro de una misma prueba (más rápido que un proyecto por
 * tamaño) y se mide sobre el viewport real, sin el ancho de la barra de desplazamiento.
 */
interface Pantalla {
  readonly nombre: string;
  readonly width: number;
  readonly height: number;
}

const PANTALLAS: readonly Pantalla[] = [
  { nombre: 'iPhone SE 1.ª gen', width: 320, height: 568 },
  { nombre: 'Android compacto (Galaxy S5)', width: 360, height: 640 },
  { nombre: 'iPhone SE 2/3 y iPhone 8', width: 375, height: 667 },
  { nombre: 'iPhone 14/15', width: 390, height: 844 },
  { nombre: 'Pixel 7', width: 412, height: 915 },
  { nombre: 'iPad mini', width: 768, height: 1024 },
  { nombre: 'iPad horizontal', width: 1024, height: 768 },
  { nombre: 'Portátil HD', width: 1280, height: 720 },
  { nombre: 'Escritorio FHD', width: 1920, height: 1080 },
];

// Los dos temas que ofrecen los ajustes; alternarlos basta para que cada vuelta muestre el mensaje.
const TEMAS = ['Calma', 'Calma oscuro'] as const;

interface Medida {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly textoCortado: boolean;
}

/** Mide la región de mensajes contra el viewport y comprueba que quepa, esté centrada y no se corte. */
async function medirMensaje(page: Page, pantalla: Pantalla): Promise<Medida> {
  const mensaje = page.locator('.mz-mensajes');
  await expect(mensaje, `sin mensaje en ${pantalla.nombre}`).toBeVisible();
  const medida = await mensaje.evaluate((el): Medida => {
    const caja = el.getBoundingClientRect();
    return {
      x: caja.x,
      y: caja.y,
      width: caja.width,
      height: caja.height,
      textoCortado: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1,
    };
  });
  const ancho = await page.evaluate(() => document.documentElement.clientWidth);
  const alto = await page.evaluate(() => document.documentElement.clientHeight);

  expect(medida.x, `se sale por la izquierda en ${pantalla.nombre}`).toBeGreaterThanOrEqual(-0.5);
  expect(medida.x + medida.width, `se sale por la derecha en ${pantalla.nombre}`).toBeLessThanOrEqual(ancho + 0.5);
  expect(medida.y, `se sale por arriba en ${pantalla.nombre}`).toBeGreaterThanOrEqual(-0.5);
  expect(medida.y + medida.height, `se sale por abajo en ${pantalla.nombre}`).toBeLessThanOrEqual(alto + 0.5);
  expect(Math.abs(medida.x + medida.width / 2 - ancho / 2), `no está centrado en ${pantalla.nombre}`).toBeLessThan(1.5);
  expect(medida.textoCortado, `el texto se corta en ${pantalla.nombre}`).toBe(false);
  return medida;
}

/** Cambia de pantalla como un giro real: deja pasar un cuadro para que la interfaz se recoloque. */
async function cambiarPantalla(page: Page, pantalla: Pantalla): Promise<void> {
  await page.setViewportSize({ width: pantalla.width, height: pantalla.height });
  await page.evaluate(() => new Promise<void>((listo) => { requestAnimationFrame(() => { listo(); }); }));
}

test('el mensaje de los ajustes cabe y no tapa la barra en los tamaños típicos', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByLabel(TEMAS[0], { exact: true }).check();

  for (const [i, pantalla] of PANTALLAS.entries()) {
    await cambiarPantalla(page, pantalla);
    // Un tema distinto en cada vuelta: cada cambio guarda y muestra el mensaje otra vez.
    await page.getByLabel(TEMAS[(i + 1) % TEMAS.length] ?? TEMAS[0], { exact: true }).check();
    const medida = await medirMensaje(page, pantalla);
    const barra = await page.getByRole('navigation', { name: 'Navegación principal' }).boundingBox();
    expect(barra, `sin barra en ${pantalla.nombre}`).not.toBeNull();
    if (barra !== null) {
      expect(medida.y + medida.height, `tapa la barra en ${pantalla.nombre}`).toBeLessThanOrEqual(barra.y + 1);
    }
  }
  // El mensaje sigue siendo una sola región después de tantos cambios de pantalla.
  await expect(page.locator('[role="status"]')).toHaveCount(1);
});

test('el mensaje del lienzo cabe y no tapa las herramientas en los tamaños típicos', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(lienzoDe(page)).toBeVisible();
  await trazarMal(page, lienzoDe(page));
  await expect(page.getByRole('status').filter({ hasText: 'Ese trazo no coincide. Inténtalo otra vez.' })).toBeVisible();

  for (const pantalla of PANTALLAS) {
    await cambiarPantalla(page, pantalla);
    const medida = await medirMensaje(page, pantalla);
    const herramientas = await page.locator('.mz-sesion__pie').boundingBox();
    expect(herramientas, `sin herramientas en ${pantalla.nombre}`).not.toBeNull();
    if (herramientas !== null) {
      // Con las herramientas a la vista (aunque sea en parte), el mensaje va arriba de ellas.
      const alto = await page.evaluate(() => document.documentElement.clientHeight);
      if (herramientas.y < alto) {
        expect(medida.y + medida.height, `tapa las herramientas en ${pantalla.nombre}`).toBeLessThanOrEqual(herramientas.y + 1);
      }
    }
  }
  // Un solo mensaje: el trazo equivocado no se acumula al cambiar de tamaño.
  await expect(page.locator('.mz-mensajes')).toHaveCount(1);
});
