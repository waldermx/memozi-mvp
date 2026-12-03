import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNuevas } from './helpers';

// Tabla 15, criterio 3: «Repaso conforme al algoritmo», con datos de días anteriores. El reloj de la
// página se fija y se adelanta (Playwright clock); el planificador es el real (FSRS-6) y los
// temporizadores siguen corriendo, así que el lienzo y las animaciones funcionan como siempre.
const HORA = 3_600_000;
const DIA = 24 * HORA;
const DIA0 = new Date('2026-12-01T10:00:00').getTime();
const CARACTER: Readonly<Record<string, string>> = { bā: '八', yī: '一' };

/**
 * Recorre la sesión hasta el resumen y devuelve el pinyin de cada turno, en orden. En los repasos
 * cuyo pinyin está en `conPista`, pide la pista antes de escribir (ADR-0023: «difícil»).
 */
async function recorrerSesion(page: Page, conPista: readonly string[] = []): Promise<string[]> {
  const turnos: string[] = [];
  const resumen = page.getByRole('heading', { name: '¡Buena sesión!' });
  const empezar = page.getByRole('button', { name: 'Empezar a trazar' });
  const continuar = page.getByRole('button', { name: 'Continuar' });
  const lienzo = page.locator('.mz-lienzo[data-listo="true"]');
  for (let paso = 0; paso < 30; paso++) {
    await expect(resumen.or(empezar).or(continuar).or(lienzo)).toBeVisible({ timeout: 15_000 });
    if (await resumen.isVisible()) {
      return turnos;
    }
    // Tras cada clic se espera a que el botón se vaya: guardar el repaso y pintar lo siguiente es
    // asíncrono, y otro clic en el mismo botón quedaría esperando un elemento que ya no existe.
    if (await empezar.isVisible()) {
      await empezar.click();
      await expect(empezar).toHaveCount(0);
    } else if (await continuar.isVisible()) {
      await continuar.click();
      await expect(continuar).toHaveCount(0);
    } else {
      const pinyin = (await page.locator('.mz-consigna .mz-pinyin').textContent()) ?? '';
      turnos.push(pinyin);
      if (conPista.includes(pinyin) && await page.getByRole('button', { name: 'Pista' }).isVisible()) {
        await page.getByRole('button', { name: 'Pista' }).click();
      }
      await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, CARACTER[pinyin] ?? ''));
      await expect(lienzoDe(page)).not.toHaveAttribute('data-listo', 'true');
    }
  }
  throw new Error('La sesión no terminó');
}

async function irA(page: Page, ms: number): Promise<void> {
  await page.clock.setFixedTime(ms);
  await page.reload();
  await page.getByRole('heading', { name: 'Hola de nuevo' }).waitFor();
}

test('con historial de varios días, la cola trae las vencidas de la más atrasada a la más reciente', async ({ page }) => {
  // Prueba la lógica de la cola con el reloj sustituto, no el navegador: basta un perfil (decisión del autor).
  test.skip(test.info().project.name !== 'chromium-escritorio', 'Prueba de lógica; basta Chromium escritorio');
  test.setTimeout(180_000);
  await page.clock.setFixedTime(DIA0);
  await abrirInicio(page);
  await sembrarSoloNuevas(page, ['八', '一']);
  await page.reload();
  await expect(page.getByText('2 nuevas de hoy', { exact: true })).toBeVisible();

  // Día 0: dos palabras nuevas, intercaladas por etapa (ADR-0024).
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  // Una pista en la etapa evaluada produce pasos FSRS de minutos.
  expect(await recorrerSesion(page, ['bā', 'yī'])).toEqual(['bā', 'yī', 'bā', 'yī', 'bā', 'yī']);
  await page.getByRole('button', { name: 'Volver al inicio' }).click();

  // Una sesión terminada no genera otra unos minutos después.
  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
  await expect(page.getByText(/El siguiente es (mañana|en \d+ días)/)).toBeVisible();
  // ADR-0026: no quedan palabras nuevas sin tarjeta, así que no se ofrece otro bloque.
  await expect(page.getByRole('button', { name: 'Aprender caracteres nuevos' })).toHaveCount(0);

  // Aunque transcurran los pasos de minutos, hoy sigue todo al día.
  await irA(page, DIA0 + 2 * HORA);
  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
  await irA(page, DIA0 + DIA);
  await expect(page.getByText('2 repasos pendientes', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  // 八 se escribe con pista: «difícil» programa un intervalo más corto que «bien» (ADR-0023).
  expect((await recorrerSesion(page, ['bā'])).sort()).toEqual(['bā', 'yī']);
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();

  // Semanas después las dos están vencidas; 八 vencía antes, así que es la más atrasada y va primero,
  // aunque en un empate el orden de las claves pondría 一 delante.
  await irA(page, DIA0 + 20 * DIA);
  await expect(page.getByText('2 repasos pendientes', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  expect(await recorrerSesion(page)).toEqual(['bā', 'yī']);
});
