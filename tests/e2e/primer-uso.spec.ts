import { expect, test, type Page } from '@playwright/test';
import { continuar, dibujarCaracter, lienzoDe, medianasDe } from './helpers';

// HU-08, RF-10 y Figura 2: bienvenida, niveles en práctica (ADR-0042) y ritmo, práctica guiada con 一, sugerencia de
// instalar y almacenamiento persistente. «Como máximo tres pantallas antes de la primera práctica. Se
// pueden omitir. Ninguna pide correo ni datos personales.» Pantallas «Bienvenida 1 a 3» de Penpot.

/** Registra las llamadas a navigator.storage.persist() (Figura 2: «pedir almacenamiento persistente»). */
async function espiarPersistencia(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const registro = { llamadas: 0 };
    (window as unknown as { persistencia: typeof registro }).persistencia = registro;
    Object.defineProperty(navigator.storage, 'persist', { configurable: true, value: () => { registro.llamadas++; return Promise.resolve(true); } });
  });
}

test('el primer uso completo: tres pantallas, práctica con 一, instalación y la app con lo elegido', async ({ page }) => {
  await espiarPersistencia(page);
  await page.goto('/');
  // Figura 2: qué hace MemoZi y que funciona sin conexión y sin cuenta.
  await expect(page.getByRole('heading', { name: 'Aprende a escribir a mano' })).toBeVisible();
  await expect(page.getByText('Funciona sin conexión y sin cuenta.')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Siguiente' }).click();

  await expect(page.getByRole('heading', { name: 'Tus niveles y tu meta' })).toBeVisible();
  // ADR-0042: se eligen los niveles en práctica, de HSK 1 a 6, con HSK 1 marcado.
  const niveles = page.getByRole('group', { name: '¿Qué niveles quieres practicar?' });
  await expect(niveles.getByRole('checkbox')).toHaveCount(6);
  await expect(niveles.getByRole('checkbox', { name: 'HSK 1' })).toBeChecked();
  // Evaluación heurística A-01: la meta es de palabras, como cuenta la app.
  await expect(page.getByRole('group', { name: 'Meta diaria de palabras nuevas' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^10/ })).toBeChecked();
  await niveles.getByRole('checkbox', { name: 'HSK 2' }).check();
  await niveles.getByRole('checkbox', { name: 'HSK 1' }).uncheck();
  await page.getByRole('radio', { name: /^15/ }).check();
  await page.getByRole('button', { name: 'Siguiente' }).click();

  await expect(page.getByRole('heading', { name: 'Elige tu tema' })).toBeVisible();
  await page.getByRole('radio', { name: 'Té' }).check();
  await page.getByRole('radio', { name: 'Oscuro' }).check();
  // El tema se ve al elegirlo.
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'te-oscuro');
  await page.getByRole('button', { name: 'Empezar' }).click();

  // Tercera pantalla superada: la siguiente ya es la práctica guiada con 一.
  await expect(page.getByRole('img', { name: '一' })).toBeVisible();
  await page.getByRole('button', { name: 'Empezar a trazar' }).click();
  const medianas = await medianasDe(page, '一');
  for (const etapa of ['Trazos guía', 'Contorno', 'En blanco']) {
    await expect(page.getByRole('img', { name: new RegExp(`Paso \\d+ de \\d+: ${etapa}$`) })).toBeVisible();
    await dibujarCaracter(page, lienzoDe(page), medianas);
  }
  await continuar(page);

  // Figura 2: al final se sugiere instalar y se pide almacenamiento persistente.
  await expect(page.getByRole('heading', { name: 'Llévala contigo' })).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => (window as unknown as { persistencia: { llamadas: number } }).persistencia.llamadas)).toBe(1);
  await page.getByRole('button', { name: 'Ir al inicio' }).click();

  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  // ADR-0026: 一 ya ocupó uno de los 15 del día.
  await expect(page.getByText('14 nuevas de hoy')).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'te-oscuro');
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  // ADR-0042: solo HSK 2 en práctica; su lección 1 empieza por 觉得 (ADR-0038).
  await page.getByRole('button', { name: 'Empezar sesión' }).click();
  await expect(page.getByRole('img', { name: '觉得' })).toBeVisible();
});

test('«Saltar» en la primera pantalla aplica los valores predeterminados (HU-08, Pressman, p. 315)', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await expect(page.getByText('10 nuevas de hoy')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'calma');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
});

test('«Saltar» después de elegir conserva lo elegido y completa el resto con los predeterminados', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('radio', { name: /^5/ }).check();
  await page.getByRole('button', { name: 'Saltar' }).click();
  await expect(page.getByText('5 nuevas de hoy')).toBeVisible();
});

test('«Atrás» vuelve a la pantalla anterior sin perder lo elegido', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('checkbox', { name: 'HSK 3' }).check();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Atrás' }).click();
  await expect(page.getByRole('checkbox', { name: 'HSK 3' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'HSK 1' })).toBeChecked();
});

// I-2 del autor: quien ya usa MemoZi importa su respaldo desde la bienvenida y se salta el resto.
test('desde la bienvenida se importa un respaldo y se entra directo al inicio', async ({ page }) => {
  await page.goto('/');
  const ahora = Date.now();
  const respaldo = {
    format: 'memozi-respaldo', version: 2, exportedAtMs: ahora,
    settings: { pace: 'relajado', updatedAtMs: { pace: ahora - 1000 } },
    reviews: [{ id: 'r-1', wordId: '爱', atMs: ahora - 3 * 86_400_000, grade: 'good', errorsByChar: { 爱: 0 }, hints: 0, durationMs: 1000, deviceId: 'otro', schedulerVersion: 'fsrs-6' }],
  };
  await page.locator('input[type=file]').setInputFiles({ name: 'respaldo.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(respaldo)) });
  await expect(page.getByRole('heading', { name: 'Hola de nuevo' })).toBeVisible();
  await expect(page.getByText('1 repaso pendiente', { exact: true })).toBeVisible();
  // El ritmo del respaldo (relajado) manda: 5 nuevas.
  await expect(page.getByText('5 nuevas de hoy')).toBeVisible();
});

test('un respaldo dañado en la bienvenida avisa y no sale del primer uso', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type=file]').setInputFiles({ name: 'roto.json', mimeType: 'application/json', buffer: Buffer.from('{"formato": ') });
  await expect(page.getByText('El archivo no es un respaldo de MemoZi o está dañado. No se cambió nada.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Aprende a escribir a mano' })).toBeVisible();
});

// Figura 2 y Wargo (2020, cap. 2): el botón «Instalar» solo aparece si el navegador lo permite.
test('con el aviso de instalación del navegador, «Instalar» lo muestra', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const evento = new Event('beforeinstallprompt') as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
    (window as unknown as { instalaciones: number }).instalaciones = 0;
    evento.prompt = () => { (window as unknown as { instalaciones: number }).instalaciones++; return Promise.resolve(); };
    evento.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(evento);
  });
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Guardar y salir' }).click();
  await page.getByRole('button', { name: 'Instalar' }).click();
  expect(await page.evaluate(() => (window as unknown as { instalaciones: number }).instalaciones)).toBe(1);
});

test('sin el aviso del navegador, se explica cómo instalar desde su menú', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Siguiente' }).click();
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('button', { name: 'Salir de la sesión' }).click();
  await page.getByRole('button', { name: 'Guardar y salir' }).click();
  await expect(page.getByRole('heading', { name: 'Llévala contigo' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
  await expect(page.getByText(/menú del navegador/)).toBeVisible();
});
