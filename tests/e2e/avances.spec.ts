import { expect, test } from '@playwright/test';
import { abrirInicio, sembrarHistorial } from './helpers';

// Evaluación heurística A-01 (docs/usabilidad): Penpot dice «caracteres», pero las cifras son palabras.
// HU-09, RF-11 y §3.5: avances por nivel y previsión, calculados con el registro local.
// ADR-0031 y ADR-0049: la pantalla toma las estadísticas de Anki adaptadas a MemoZi.


test('sin repasos, Avances muestra «Aún no hay datos» y deja empezar la sesión', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();
  await expect(page.getByRole('heading', { name: 'Aún no hay datos' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('button', { name: 'Salir de la sesión' })).toBeVisible();
});

test('con repasos, Avances muestra las estadísticas esenciales', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [
    { wordId: '爱', diasAtras: 0, grade: 'good' },
    { wordId: '八', diasAtras: 1, grade: 'hard' },
    { wordId: '爸爸', diasAtras: 2, grade: 'good' },
    { wordId: '吧', diasAtras: 2, grade: 'good' },
    { wordId: '杯子', diasAtras: 5, grade: 'again' },
  ]);
  await page.reload();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();

  const niveles = page.getByRole('region', { name: 'Palabras aprendidas por nivel' });
  await expect(niveles.getByRole('progressbar', { name: 'HSK 1' })).toHaveAttribute('aria-valuenow', '4');
  await expect(niveles.getByText('4 de 150')).toBeVisible();
  await expect(niveles.getByRole('progressbar', { name: 'HSK 2' })).toHaveAttribute('aria-valuenow', '1');
  await expect(niveles.getByRole('listitem').filter({ hasText: 'HSK 1' }).getByText('Por repasar: 1 · Nuevas: 146')).toBeVisible();
  await expect(niveles.getByRole('listitem').filter({ hasText: 'HSK 3' }).getByText('Por repasar: 0 · Nuevas: 298')).toBeVisible();

  const prevision = page.getByRole('region', { name: 'Previsión de repasos · 30 días' });
  await expect(prevision.getByRole('listitem')).toHaveCount(30);
  await expect(prevision.getByRole('listitem', { name: /: 1 repaso$/ })).toHaveCount(1);
  await expect(prevision.getByRole('listitem', { name: /: 4 repasos$/ })).toHaveCount(1);

  await expect(page.getByRole('region', { name: 'Repasos por día · 30 días' }).getByRole('listitem')).toHaveCount(30);
  await expect(page.getByRole('region', { name: 'Tu colección' })).toContainText('80 %');
  await expect(page.getByRole('region', { name: 'Tu colección' })).toContainText('repasos sin «otra vez»');
  await expect(page.getByRole('region', { name: 'Intervalos de repaso' })).toHaveCount(0);
});

test('los mapas tienen espacio en teléfono y conservan los colores de cada tema', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await abrirInicio(page);
  await sembrarHistorial(page, [{ wordId: '爱', diasAtras: 0, grade: 'good' }]);
  await page.reload();
  const semana = page.getByRole('region', { name: 'Esta semana' });
  const racha = page.getByRole('region', { name: 'Racha' });
  const cajaSemana = await semana.boundingBox();
  const cajaRacha = await racha.boundingBox();
  if (!cajaSemana || !cajaRacha) throw new Error('No se encontraron las tarjetas de actividad');
  expect(cajaRacha.y).toBeGreaterThanOrEqual(cajaSemana.y + cajaSemana.height);
  const celdaRacha = await racha.locator('.mz-mapa__celda').first().boundingBox();
  const celdaSemana = await semana.locator('.mz-mapa__celda').first().boundingBox();
  expect(celdaRacha?.width).toBeGreaterThanOrEqual(18);
  expect(celdaSemana?.width).toBeGreaterThanOrEqual(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const celda = racha.locator('.mz-mapa__celda[data-nivel]').first();
  await celda.evaluate((elemento) => { elemento.setAttribute('data-nivel', '4'); });
  for (const tema of ['calma', 'calma-oscuro', 'pop', 'pop-oscuro', 'te', 'te-oscuro']) {
    await page.locator('html').evaluate((html, valor) => { html.dataset['theme'] = valor; }, tema);
    const colores = await celda.evaluate((elemento) => {
      const muestra = document.createElement('span');
      muestra.style.backgroundColor = 'var(--mz-success)';
      elemento.append(muestra);
      const resultado = { fondo: getComputedStyle(elemento).backgroundColor, exito: getComputedStyle(muestra).backgroundColor };
      muestra.remove();
      return resultado;
    });
    expect(colores.fondo).toBe(colores.exito);
  }
});

test('Inicio muestra los dos mapas de actividad', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [
    { wordId: '爱', diasAtras: 1, grade: 'good' },
    { wordId: '八', diasAtras: 2, grade: 'hard' },
    { wordId: '杯子', diasAtras: 2, grade: 'again' },
  ]);
  await page.reload();
  const racha = page.getByRole('region', { name: 'Racha' });
  // ADR-0031: mapa de calor de 13 semanas, de lunes a domingo, sin número de racha visible.
  await expect(racha.locator('.mz-mapa__dia')).toHaveText(['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']);
  await expect(racha.locator('.mz-mapa__celda')).toHaveCount(91);
  await expect(racha.getByRole('img', { name: 'Racha de 2 días. 2 días con repasos en las últimas 13 semanas.' })).toBeVisible();
  await expect(racha.getByText('2 días')).toHaveCount(0);

  const semana = page.getByRole('region', { name: 'Esta semana' });
  // Pedido del autor: la semana en curso de lunes a viernes, con las iniciales de Avances.
  await expect(semana.locator('.mz-mapa__dia')).toHaveText(['L', 'M', 'M', 'J', 'V']);
  await expect(semana.locator('.mz-mapa__celda')).toHaveCount(5);
  await expect(semana.getByRole('img', { name: /^Esta semana: \d de 5 días con repasos\.$/ })).toBeVisible();
});
