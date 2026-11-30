import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { abrirInicio } from './helpers';

// Tabla 4 (DoD, accesibilidad) y RNF-04: revisión automática WCAG 2.2 AA de cada pantalla
// principal. axe no sustituye la revisión manual con lector de pantalla ni cubre el gesto de trazo.
async function violaciones(page: Page): Promise<string[]> {
  const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return resultado.violations.map((v) => `${v.id} (${v.impact ?? 'sin impacto'}): ${String(v.nodes.length)} nodos`);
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
