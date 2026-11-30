import { expect, test } from '@playwright/test';
import { abrirInicio, sembrarHistorial } from './helpers';

// Evaluación heurística A-01 (docs/usabilidad): Penpot dice «caracteres», pero las cifras son palabras.
// HU-09, RF-11 y §3.5: avances por nivel, racha y actividad, calculados con el registro local.
// Penpot «Avances», «Avances · sin datos» e «Inicio». ADR-0031.


test('sin repasos, Avances muestra «Aún no hay datos» y deja empezar la sesión', async ({ page }) => {
  await abrirInicio(page);
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Avances' }).click();
  await expect(page.getByRole('heading', { name: 'Aún no hay datos' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('button', { name: 'Salir de la sesión' })).toBeVisible();
});

test('con repasos, Avances muestra los niveles, la racha, la actividad, la previsión y los aciertos', async ({ page }) => {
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
  await expect(niveles.getByRole('listitem').filter({ hasText: 'HSK 1' }).getByText('Por repasar: 0 · Nuevas: 146')).toBeVisible();
  await expect(niveles.getByRole('listitem').filter({ hasText: 'HSK 3' }).getByText('Por repasar: 0 · Nuevas: 298')).toBeVisible();

  const racha = page.getByRole('region', { name: 'Racha y actividad' });
  await expect(racha.getByText('3 días')).toBeVisible();
  // RNF-04: cada día de la cuadrícula se lee con su número de repasos.
  await expect(racha.getByRole('listitem')).toHaveCount(30);
  await expect(racha.getByText(/: 2 repasos$/)).toHaveCount(1);
  // Evaluación heurística A-02: la cuadrícula dice qué columna es cada día de la semana.
  await expect(racha.locator('.mz-semana > span')).toHaveText(['L', 'M', 'M', 'J', 'V', 'S', 'D']);

  const prevision = page.getByRole('region', { name: 'Previsión de repasos · 7 días' });
  await expect(prevision.getByRole('listitem')).toHaveCount(7);
  await expect(prevision.getByText(/: 5 repasos$/)).toHaveCount(1);

  const aciertos = page.getByRole('region', { name: 'Aciertos por semana' });
  await expect(aciertos.getByRole('listitem')).toHaveCount(4);
  await expect(aciertos.getByText(/3 aciertos de 5 repasos/)).toHaveCount(1);
});

test('Inicio muestra la racha y los últimos caracteres aprendidos, que abren su ficha', async ({ page }) => {
  await abrirInicio(page);
  await sembrarHistorial(page, [
    { wordId: '爱', diasAtras: 1, grade: 'good' },
    { wordId: '八', diasAtras: 2, grade: 'hard' },
    { wordId: '杯子', diasAtras: 2, grade: 'again' },
  ]);
  await page.reload();
  const racha = page.getByRole('region', { name: 'Racha' });
  // ADR-0031: hoy sin repasos todavía no corta la racha.
  await expect(racha.getByText('2 días')).toBeVisible();
  await expect(racha.getByRole('img', { name: 'Últimos 7 días: 2 con repasos' })).toBeVisible();

  const ultimos = page.getByRole('region', { name: 'Últimas palabras aprendidas' });
  await expect(ultimos.getByRole('button')).toHaveCount(2);
  await ultimos.getByRole('button', { name: /^爱/ }).click();
  await expect(page.getByRole('heading', { name: 'ài' })).toBeVisible();
});
