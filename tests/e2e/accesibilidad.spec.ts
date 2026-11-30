import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNueva, sembrarUnRepaso } from './helpers';

// Tabla 4 (DoD, accesibilidad) y RNF-04: revisión automática WCAG 2.2 AA de cada pantalla
// principal. axe no sustituye la revisión manual con lector de pantalla ni cubre el gesto de trazo.
async function violaciones(page: Page): Promise<string[]> {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return resultado.violations.map((v) => `${v.id} (${v.impact ?? 'sin impacto'}): ${String(v.nodes.length)} nodos`);
}

/**
 * Los cuatro temas se revisan en Chromium escritorio; Pixel 7 y Firefox revisan Calma. El contraste
 * de los colores no depende del motor (decisión del autor, sprint 4; lo prueba también design-tokens).
 */
function soloCalmaFueraDeEscritorio(tema: string): void {
  test.skip(tema !== 'calma' && test.info().project.name !== 'chromium-escritorio', 'Los cuatro temas se revisan en Chromium escritorio');
}

async function revisar(page: Page): Promise<void> {
  expect(await violaciones(page)).toEqual([]);
}

test('el revisor detecta un botón sin nombre accesible (control de la prueba)', async ({ page }) => {
  await abrirInicio(page);
  await page.evaluate(() => { document.body.append(document.createElement('button')); });
  expect((await violaciones(page)).some((v) => v.startsWith('button-name'))).toBe(true);
});

const PANTALLAS = [
  { nombre: 'Inicio', boton: null },
  { nombre: 'Diccionario', boton: 'Diccionario' },
  { nombre: 'Avances', boton: 'Avances' },
  { nombre: 'Cuenta', boton: 'Cuenta' },
] as const;

for (const pantalla of PANTALLAS) {
  test(`RNF-04: ${pantalla.nombre} no tiene violaciones WCAG 2.2 AA detectables`, async ({ page }) => {
    await abrirInicio(page);
    if (pantalla.boton !== null) {
      await page.getByRole('button', { name: pantalla.boton, exact: true }).click();
    }
    await revisar(page);
  });
}

// RF-17 y ADR-0020: los cuatro temas de Penpot pasan la revisión en las pantallas de este sprint
// (diccionario, ficha, presentación y lienzo). El contraste de cada par de colores lo prueba
// además tests/integration/design-tokens.test.ts.
for (const tema of ['calma', 'calma-oscuro', 'pop', 'te']) {
  test(`RNF-04: diccionario, ficha y sesión sin violaciones en el tema ${tema}`, async ({ page }) => {
    soloCalmaFueraDeEscritorio(tema);
    await abrirInicio(page);
    await sembrarSoloNueva(page, '八');
    await page.reload();
    await page.evaluate((t) => { document.documentElement.dataset['theme'] = t; }, tema);
    await abrirDiccionario(page);
    await page.evaluate((t) => { document.documentElement.dataset['theme'] = t; }, tema);
    await revisar(page);
    await page.getByRole('button', { name: '八 bā, Nuevo' }).click();
    await revisar(page);
    await page.getByRole('button', { name: 'Inicio' }).click();
    await page.evaluate((t) => { document.documentElement.dataset['theme'] = t; }, tema);
    await page.getByRole('button', { name: 'Empezar sesión' }).click();
    await revisar(page);
    await page.getByRole('button', { name: 'Empezar a trazar' }).click();
    await expect(page.locator('.mz-lienzo__escritura svg')).toBeVisible();
    await revisar(page);
  });
}

// Sprint 4: las pantallas nuevas de la sesión de repaso, en los cuatro temas: el repaso con su
// etiqueta (pedido n.º 10), los dos diálogos del diccionario (ADR-0025), el cierre de la palabra
// (pedido n.º 9), el resumen (HU-07) y «Todo al día» (HU-03).
for (const tema of ['calma', 'calma-oscuro', 'pop', 'te']) {
  test(`RNF-04: repaso, diálogos, cierre, resumen y «Todo al día» sin violaciones en el tema ${tema}`, async ({ page }) => {
    soloCalmaFueraDeEscritorio(tema);
    await abrirInicio(page);
    await sembrarUnRepaso(page, '八');
    await page.reload();
    const tematizar = (): Promise<void> => page.evaluate((t) => { document.documentElement.dataset['theme'] = t; }, tema);
    await tematizar();
    await page.getByRole('button', { name: 'Empezar sesión' }).click();
    await expect(lienzoDe(page)).toHaveAttribute('data-listo', 'true');
    await revisar(page);
    await page.getByRole('button', { name: 'Diccionario' }).click();
    await revisar(page);
    await page.getByRole('button', { name: 'Abrir el diccionario' }).click();
    await revisar(page);
    await page.getByRole('button', { name: 'Volver al ejercicio' }).click();
    const medianas = await medianasDe(page, '八');
    await dibujarCaracter(page, lienzoDe(page), medianas);
    await expect(page.getByRole('button', { name: 'Continuar' })).toBeVisible({ timeout: 15_000 });
    await revisar(page);
    await continuar(page);
    // §3.4: el repaso vuelve en blanco, sin contorno.
    await dibujarCaracter(page, lienzoDe(page), medianas);
    await continuar(page);
    await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 15_000 });
    await revisar(page);
    await page.getByRole('button', { name: 'Volver al inicio' }).click();
    await tematizar();
    await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
    await revisar(page);
  });
}
