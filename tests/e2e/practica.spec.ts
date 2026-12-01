import { expect, test, type Page } from '@playwright/test';
import { abrirDiccionario, abrirInicio } from './helpers';

// ADR-0042: los niveles en práctica se eligen en la bienvenida o en el diccionario, nivel por nivel;
// las palabras sueltas se agregan desde su ficha (ADR-0032). Ajustes ya no tiene el nivel.

async function irAInicio(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Inicio' }).click();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
}

test('desde el diccionario se agrega HSK 2 a la práctica, se quita HSK 1 y la sesión empieza por HSK 2', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await expect(page.getByRole('button', { name: 'Quitar HSK 1 de la práctica' })).toBeVisible();
  await page.getByRole('group', { name: 'Filtros' }).getByRole('button', { name: 'HSK 2' }).click();
  await page.getByRole('button', { name: 'Agregar HSK 2 a la práctica' }).click();
  await expect(page.getByRole('button', { name: 'Quitar HSK 2 de la práctica' })).toBeVisible();
  await page.getByRole('button', { name: 'Quitar HSK 1 de la práctica' }).click();
  await expect(page.getByRole('button', { name: 'Agregar HSK 1 a la práctica' })).toBeVisible();

  await page.reload();
  await abrirDiccionario(page);
  await expect(page.getByRole('button', { name: 'Agregar HSK 1 a la práctica' })).toBeVisible();

  await irAInicio(page);
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  // ADR-0038: la lección 1 de HSK 2 empieza por 觉得.
  await expect(page.getByRole('img', { name: '觉得' })).toBeVisible();
});

test('sin niveles en práctica, Inicio invita a agregar un nivel o palabras desde el diccionario', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: 'Quitar HSK 1 de la práctica' }).click();
  await irAInicio(page);
  await expect(page.getByRole('button', { name: 'Empezar sesión' })).toHaveCount(0);
  await expect(page.getByText('Agrega un nivel o palabras desde el diccionario.')).toBeVisible();
  await page.getByRole('button', { name: 'Abrir el diccionario' }).click();
  await expect(page.getByRole('heading', { name: 'Diccionario', level: 1 })).toBeVisible();
});

test('al buscar no aparece el botón del nivel', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('searchbox').fill('baba');
  await expect(page.getByRole('button', { name: /de la práctica$|a la práctica$/ })).toHaveCount(0);
});
