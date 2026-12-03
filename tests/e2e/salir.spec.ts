import { expect, test } from '@playwright/test';
import { abrirInicio, dibujarCaracter, lienzoDe, medianasDe, sembrarSoloNuevas, sembrarUnRepaso } from './helpers';

// Pedido n.º 12 del autor: al tocar la X de la sesión se pregunta si de verdad quiere salir, con las
// palabras que faltan. «Continuar sesión» es el predeterminado y también responde a Escape.

test('la X pide confirmación; Escape y «Continuar sesión» siguen, «Guardar y salir» sale', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNuevas(page, ['八', '爱']);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();

  const dialogo = page.getByRole('dialog', { name: '¿Seguro que quieres salir?' });
  await expect(dialogo.getByText('Te quedan solo 2 repasos')).toBeVisible();
  await expect(dialogo.getByRole('button', { name: 'Continuar sesión' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Empezar a trazar' })).toBeVisible();

  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Continuar sesión' }).click();
  await expect(page.locator('.mz-lienzo').first()).toBeVisible();

  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Guardar y salir' }).click();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
});

test('con una sola palabra pendiente, el aviso va en singular', async ({ page }) => {
  await abrirInicio(page);
  await sembrarSoloNuevas(page, ['八']);
  await page.reload();
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await expect(page.getByText('Te queda solo 1 repaso')).toBeVisible();
});

for (const medio of ['X', 'Atrás'] as const) {
  test(`${medio} permite salir desde el cierre y conserva la palabra terminada`, async ({ page }) => {
    await abrirInicio(page);
    await sembrarUnRepaso(page, '八');
    await page.reload();
    await page.getByRole('button', { name: 'Empezar sesión' }).click();
    await dibujarCaracter(page, lienzoDe(page), await medianasDe(page, '八'));
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible({ timeout: 15_000 });

    if (medio === 'X') {
      await page.getByRole('button', { name: 'Salir de la sesión' }).click();
    } else {
      await page.goBack();
    }
    await page.getByRole('button', { name: 'Continuar sesión' }).click();
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();
    if (medio === 'X') {
      await page.getByRole('button', { name: 'Salir de la sesión' }).click();
    } else {
      await page.goBack();
    }
    await page.getByRole('button', { name: 'Guardar y salir' }).click();
    await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
    const sessions = await page.evaluate(() => new Promise<{ attempts: number; reviewedWordIds: string[] }[]>((resolve, reject) => {
      const req = indexedDB.open('memozi');
      req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
      req.onsuccess = () => {
        const db = req.result;
        const all = db.transaction('sessions').objectStore('sessions').getAll();
        all.onerror = () => { reject(all.error ?? new Error('IndexedDB')); };
        all.onsuccess = () => { db.close(); resolve(all.result as { attempts: number; reviewedWordIds: string[] }[]); };
      };
    }));
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.attempts).toBe(1);
    expect(sessions[0]?.reviewedWordIds).toHaveLength(1);
  });
}
