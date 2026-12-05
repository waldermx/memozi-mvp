import { expect, test } from '@playwright/test';
import { abrirDiccionario, abrirInicio } from './helpers';

// ADR-0039 y ADR-0048 (B1 y B2 de Penpot): la ficha muestra, por carácter, su significado solo, el
// radical con su significado y el «Origen»; sin pista de Make Me a Hanzi, el «Origen» no aparece.

test('la ficha de 好 muestra el significado del carácter, el radical con su significado y el origen', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: /^好 hǎo/ }).click();
  const caracteres = page.getByRole('group', { name: 'Caracteres' });
  await expect(caracteres.getByRole('heading', { name: '好', exact: true, level: 3 })).toBeVisible();
  await expect(caracteres.getByRole('heading', { name: 'Origen · Ideograma', level: 4 })).toBeVisible();
  await expect(caracteres.getByText(/^Significado \S/)).toBeVisible();
  await expect(caracteres.getByText(/^Radical 女 · \S/)).toBeVisible();
  await expect(caracteres.getByText('Ideograma', { exact: true })).toBeVisible();
});

test('en un pictofonético, el origen dice qué parte aporta el significado y cuál el sonido', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: /^喝 hē/ }).click();
  const caracteres = page.getByRole('group', { name: 'Caracteres' });
  await expect(caracteres.getByText('Pictofonético', { exact: true })).toBeVisible();
  await expect(caracteres.getByText('口 aporta el significado y 曷 el sonido.')).toBeVisible();
});

test('sin pista de origen, la ficha muestra el significado y el radical pero no el «Origen»', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: /^七 qī/ }).click();
  const caracteres = page.getByRole('group', { name: 'Caracteres' });
  await expect(caracteres.getByText(/^Significado \S/)).toBeVisible();
  await expect(caracteres.getByText(/^Radical 一 · \S/)).toBeVisible();
  await expect(caracteres.getByText('Origen')).toHaveCount(0);
});

// ADR-0051 y N-05 de la revisión del 2026-12-03: la ficha dice qué es un borrador escrito con IA.
const NOTA_DEFINICION = 'Borrador escrito con IA, pendiente de revisión: puede tener errores.';
const NOTA_CARACTERES = 'Estas notas son un borrador escrito con IA, pendiente de revisión: pueden tener errores.';

test('en HSK 1 la definición es propia y solo las notas del carácter dicen que son borrador de IA', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: /^好 hǎo/ }).click();
  await expect(page.getByRole('group', { name: 'Caracteres' }).getByText(NOTA_CARACTERES)).toBeVisible();
  await expect(page.getByText(NOTA_DEFINICION)).toHaveCount(0);
});

test('en HSK 2 la definición dice que es un borrador escrito con IA', async ({ page }) => {
  await abrirInicio(page);
  await abrirDiccionario(page);
  await page.getByRole('button', { name: 'HSK 2', exact: true }).click();
  await page.getByRole('button', { name: /^吧 ba/ }).click();
  await expect(page.getByText(NOTA_DEFINICION)).toBeVisible();
});
