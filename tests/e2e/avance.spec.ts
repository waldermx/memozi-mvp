import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarRepasos, sembrarSoloNueva } from './helpers';

// Pedido n.º 29 (decisión del autor) y ADR-0034: salir a media sesión, desde Inicio, desde recientes o
// porque Android cerró la app, no pierde el avance. La etapa alcanzada por una palabra nueva se
// retoma, y el registro de la sesión se guarda al pasar a segundo plano. §3.4: «la sesión se
// interrumpe en cualquier momento sin perder lo hecho».

async function sesionesGuardadas(page: Page): Promise<number> {
  return page.evaluate(() => new Promise<number>((resolve, reject) => {
    const req = indexedDB.open('memozi');
    req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
    req.onsuccess = () => {
      const db = req.result;
      const contar = db.transaction('sessions').objectStore('sessions').count();
      contar.onsuccess = () => { db.close(); resolve(contar.result); };
    };
  }));
}

test('una palabra nueva que pasó la guía se retoma en el contorno aunque la app se cierre', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNueva(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible({ timeout: 15_000 });

  // Como si Android cerrara la app: se recarga sin pasar por la X.
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await expect(page.getByRole('img', { name: 'Paso 3 de 4: Contorno' })).toBeVisible();
});

test('al pasar a segundo plano se guarda la sesión con lo terminado', async ({ page }) => {
  await abrirInicio(page);
  await sembrarRepasos(page, ['八', '人']);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  const primera = (await page.locator('.mz-consigna').textContent()) ?? '';
  const palabra = primera.includes('bā') ? '八' : '人';
  await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, palabra));
  await continuar(page);
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 2 de 2' })).toBeVisible({ timeout: 15_000 });
  expect(await sesionesGuardadas(page)).toBe(0);

  // La app pasa a segundo plano (Inicio, recientes o pantalla apagada).
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => sesionesGuardadas(page)).toBe(1);
});
