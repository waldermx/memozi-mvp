import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNueva, sembrarUnRepaso, trazarMal } from './helpers';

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

// Dos de los temas de los ajustes (ADR-0028); alternarlos basta para que cada vuelta muestre el mensaje.
const TEMAS = ['Calma', 'Pop'] as const;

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

/**
 * Estas pruebas fijan su propio viewport, así que en el perfil Pixel 7 repetirían lo mismo que
 * Chromium escritorio. Firefox sí las corre: su motor de maquetación es otro (decisión del autor).
 */
function sinPixel7(): void {
  test.skip(test.info().project.name === 'chromium-android', 'Las pruebas fijan su propio viewport; Chromium escritorio ya las cubre');
}

/** Cambia de pantalla como un giro real: deja pasar un cuadro para que la interfaz se recoloque. */
async function cambiarPantalla(page: Page, pantalla: Pantalla): Promise<void> {
  await page.setViewportSize({ width: pantalla.width, height: pantalla.height });
  await page.evaluate(() => new Promise<void>((listo) => { requestAnimationFrame(() => { listo(); }); }));
}

test('el mensaje de los ajustes cabe y no tapa la barra en los tamaños típicos', async ({ page }) => {
  sinPixel7();
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Ajustes/ }).click();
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
  sinPixel7();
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

/**
 * Pedido n.º 2 y RNF-04: la interfaz se adapta a cualquier tamaño. En cada pantalla y en los nueve
 * tamaños: nada desborda a lo ancho, ningún control queda fuera del ancho visible y todos miden al
 * menos 48 px (guía de estilo; WCAG 2.5.8 pide 24).
 */
async function revisarEnTodosLosTamanos(page: Page, nombre: string): Promise<void> {
  for (const pantalla of PANTALLAS) {
    await cambiarPantalla(page, pantalla);
    const r = await page.evaluate(() => {
      const ancho = document.documentElement.clientWidth;
      const visibles = [...document.querySelectorAll<HTMLElement>('button, input[type="search"], .mz-opcion, .mz-lienzo')].filter((el) => {
        const caja = el.getBoundingClientRect();
        return caja.width > 0 && caja.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      const nombreDe = (el: HTMLElement): string => (el.getAttribute('aria-label') ?? el.textContent).trim().slice(0, 40);
      return {
        desborde: document.documentElement.scrollWidth - ancho,
        fuera: visibles.filter((el) => { const c = el.getBoundingClientRect(); return c.left < -1 || c.right > ancho + 1; }).map(nombreDe),
        pequenos: visibles
          .filter((el) => el.matches('button, input, .mz-opcion'))
          .filter((el) => { const c = el.getBoundingClientRect(); return c.width < 47.5 || c.height < 47.5; })
          .map(nombreDe),
      };
    });
    expect(r.desborde, `${nombre} desborda a lo ancho en ${pantalla.nombre}`).toBeLessThanOrEqual(1);
    expect(r.fuera, `${nombre}: controles fuera del ancho en ${pantalla.nombre}`).toEqual([]);
    expect(r.pequenos, `${nombre}: controles de menos de 48 px en ${pantalla.nombre}`).toEqual([]);
  }
  await cambiarPantalla(page, { nombre: 'iPhone 14/15', width: 390, height: 844 });
}

test('pedido n.º 2: Inicio, diccionario, ficha, sesión, diálogos, resumen y cuenta caben en los nueve tamaños', async ({ page }) => {
  sinPixel7();
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await revisarEnTodosLosTamanos(page, 'Inicio');

  await abrirDiccionario(page);
  await revisarEnTodosLosTamanos(page, 'Diccionario');
  await page.getByRole('searchbox', { name: 'Buscar por carácter, pinyin o significado' }).fill('baba');
  // sembrarUnRepaso da tarjeta a todo el catálogo, así que el estado no es «Nuevo».
  await page.getByRole('button', { name: /^爸爸 bà ba,/ }).click();
  await revisarEnTodosLosTamanos(page, 'Ficha');

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Inicio' }).click();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(lienzoDe(page)).toHaveAttribute('data-listo', 'true');
  await revisarEnTodosLosTamanos(page, 'Repaso');
  await page.getByRole('button', { name: 'Diccionario' }).click();
  await revisarEnTodosLosTamanos(page, 'Confirmación del diccionario');
  await page.getByRole('button', { name: 'Abrir el diccionario' }).click();
  await revisarEnTodosLosTamanos(page, 'Ficha en la sesión');
  await page.getByRole('button', { name: 'Volver al ejercicio' }).click();

  const medianas = await medianasDe(page, '八');
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible({ timeout: 15_000 });
  await revisarEnTodosLosTamanos(page, 'Cierre de la palabra');
  await continuar(page);
  // «Otra vez» por el diccionario: el repaso vuelve en blanco (§3.4).
  await dibujarCaracter(page, lienzoDe(page), medianas);
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
  await revisarEnTodosLosTamanos(page, 'Resumen');
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
  await revisarEnTodosLosTamanos(page, 'Todo al día');

  const nav = page.getByRole('navigation', { name: 'Navegación principal' });
  await nav.getByRole('button', { name: 'Avances' }).click();
  await revisarEnTodosLosTamanos(page, 'Avances');
  await nav.getByRole('button', { name: 'Cuenta' }).click();
  await revisarEnTodosLosTamanos(page, 'Cuenta');
  await page.getByRole('button', { name: /^Ajustes/ }).click();
  await revisarEnTodosLosTamanos(page, 'Ajustes');
  await page.getByRole('button', { name: 'Restablecer valores' }).click();
  await revisarEnTodosLosTamanos(page, 'Confirmación de restablecer');
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await nav.getByRole('button', { name: 'Cuenta' }).click();
  await page.getByRole('button', { name: /^Acerca de/ }).click();
  await revisarEnTodosLosTamanos(page, 'Acerca de y licencias');
});

test('pedido n.º 2: la presentación y la guía de una palabra nueva caben en los nueve tamaños', async ({ page }) => {
  sinPixel7();
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirInicio(page);
  await sembrarSoloNueva(page, '爸爸');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await revisarEnTodosLosTamanos(page, 'Presentación');
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(lienzoDe(page)).toHaveAttribute('data-listo', 'true');
  await revisarEnTodosLosTamanos(page, 'Guía');
});
