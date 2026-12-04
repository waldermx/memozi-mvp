import { expect, test } from '@playwright/test';
import { abrirInicio } from './helpers';

test('el aprendizaje extra pregunta la cantidad, advierte y usa la selección', async ({ page }) => {
  await abrirInicio(page);

  // Consume el cupo local de 10 sin crear tarjetas vencidas; aún quedan palabras del catálogo.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('memozi');
      request.onsuccess = () => { resolve(request.result); };
      request.onerror = () => { reject(new Error('No se pudo abrir IndexedDB')); };
    });
    const tx = db.transaction('reviews', 'readwrite');
    const reviews = tx.objectStore('reviews');
    for (let i = 0; i < 10; i++) {
      reviews.put({
        id: `aprendizaje-extra-${String(i)}`,
        wordId: `palabra-ya-empezada-${String(i)}`,
        atMs: Date.now(),
        grade: 'good',
        errorsByChar: {},
        hints: 0,
        durationMs: 0,
        deviceId: 'e2e',
        schedulerVersion: 'fsrs-6',
      });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => { resolve(); };
      tx.onerror = () => { reject(tx.error ?? new Error('No se pudieron guardar los repasos')); };
    });
    db.close();
  });
  await page.reload();

  await expect(page.getByRole('heading', { name: 'Todo al día' })).toBeVisible();
  const aprenderMas = page.getByRole('button', { name: 'Aprender caracteres nuevos' });
  await aprenderMas.click();
  let dialogo = page.getByRole('dialog', { name: 'Aprendizaje extra' });
  await expect(dialogo.getByText(/incrementará considerablemente el número de repasos/i)).toBeVisible();
  await expect(dialogo.getByLabel('¿Cuántas palabras nuevas quieres aprender?')).toHaveAttribute('min', '1');
  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialogo).toHaveCount(0);

  await aprenderMas.click();
  dialogo = page.getByRole('dialog', { name: 'Aprendizaje extra' });
  await dialogo.getByLabel('¿Cuántas palabras nuevas quieres aprender?').fill('2');
  await dialogo.getByRole('button', { name: 'Empezar a aprender' }).click();
  await expect(dialogo).toHaveCount(0);
  // Dos palabras nuevas se practican en tres etapas cada una.
  await expect(page.getByRole('progressbar', { name: 'Ejercicio 1 de 6' })).toBeVisible();

  const alternarSignificado = page.getByRole('button', { name: 'Ver significado por carácter' });
  const significados = page.locator('.mz-caracteres');
  await expect(alternarSignificado).toHaveAttribute('aria-expanded', 'false');
  await expect(significados).toBeHidden();
  await alternarSignificado.click();
  await expect(alternarSignificado).toHaveAttribute('aria-expanded', 'true');
  await expect(significados).toBeVisible();
});
