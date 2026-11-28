import { expect, test } from '@playwright/test';
import { dibujarCaracter, medianasDe, sembrarUnRepaso, abrirInicio } from './helpers';

// HU-14 y RNF-02: medición del retraso entre el fin de un trazo y su resultado en pantalla.
// Se mide en el navegador de la prueba; no sustituye la medición en el teléfono de referencia.
test('mide la latencia del trazo en el navegador de prueba', async ({ page }, testInfo) => {
  await abrirInicio(page);
  await expect(page.getByRole('heading', { name: 'Hoy' })).toBeVisible();
  await sembrarUnRepaso(page, '八');
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.locator('.lienzo')).toBeVisible();

  await page.evaluate(() => {
    const w = window as unknown as { __up: number | null; __lat: number[] };
    w.__up = null;
    w.__lat = [];
    window.addEventListener('pointerup', () => {
      w.__up = performance.now();
    }, true);
    const lienzo = document.querySelector('.lienzo');
    if (lienzo === null) {
      return;
    }
    new MutationObserver(() => {
      if (w.__up !== null) {
        w.__lat.push(performance.now() - w.__up);
        w.__up = null;
      }
    }).observe(lienzo, { childList: true, subtree: true, attributes: true });
  });

  await dibujarCaracter(page, page.locator('.lienzo'), await medianasDe(page, '八'));
  await expect(page.getByRole('heading', { name: 'Sesión terminada' })).toBeVisible({ timeout: 15_000 });

  const latencias = await page.evaluate(() => (window as unknown as { __lat: number[] }).__lat);
  const ordenadas = [...latencias].sort((a, b) => a - b);
  const mediana = ordenadas[Math.floor(ordenadas.length / 2)] ?? Number.NaN;
  testInfo.annotations.push({ type: 'latencia-mediana-ms', description: mediana.toFixed(1) });
  console.log(`latencia del trazo (${testInfo.project.name}): mediana ${mediana.toFixed(1)} ms sobre ${String(latencias.length)} trazos`);
  expect(latencias.length).toBeGreaterThan(0);
});
