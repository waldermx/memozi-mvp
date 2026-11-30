import { expect, test, type Page } from '@playwright/test';
import { abrirInicio, continuar, dibujarCaracter, lienzoDe, medianasDe, sembrarUnRepaso } from './helpers';

// Pedido n.º 13 del autor y ADR-0030: una versión nueva publicada a media sesión no corta la sesión
// ni pierde el repaso. Wargo (2020, caps. 3 y 9): el service worker nuevo se instala, toma el control
// (skipWaiting y clientsClaim con `autoUpdate`) y borra el precaché viejo al activarse.

async function controladaPorElServiceWorker(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30_000 });
}

test('una versión nueva a media sesión no corta la sesión ni pierde el repaso', async ({ page, context }) => {
  await abrirInicio(page);
  await sembrarUnRepaso(page, '八');
  await controladaPorElServiceWorker(page);
  const medianas = await medianasDe(page, '八');

  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await dibujarCaracter(page, lienzoDe(page), medianas, 8, 0, 1);
  // Si la página se recargara, esta marca desaparecería.
  await page.evaluate(() => { (window as unknown as { marca: number }).marca = 1; });

  const cambioDeControl = page.evaluate(
    () => new Promise<boolean>((resolve) => { navigator.serviceWorker.addEventListener('controllerchange', () => { resolve(true); }, { once: true }); }),
  );
  // La «versión nueva» (scripts/e2e/version-nueva.mjs): el mismo service worker con otra revisión de
  // index.html. Registrarla para el mismo alcance sigue el ciclo de una publicación real.
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-version-nueva.js', { scope: '/' }); });
  expect(await cambioDeControl).toBe(true);

  // La sesión sigue en el mismo trazo: se termina la palabra y se registra el repaso.
  await expect(lienzoDe(page)).toBeVisible();
  await dibujarCaracter(page, lienzoDe(page), medianas, 8, 1);
  await continuar(page);
  await expect(page.getByRole('heading', { name: '¡Buena sesión!' })).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => (window as unknown as { marca?: number }).marca)).toBe(1);
  await expect(page.getByText('1 repasada', { exact: true })).toBeVisible();

  // Con la versión nueva activa, la aplicación sigue funcionando sin conexión (precaché completo).
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await expect(page.getByText('Todo al día')).toBeVisible();
});
