import { expect, type Page, type Locator } from '@playwright/test';

export interface MedianData {
  readonly characters: Record<string, { medians: number[][][] }>;
}

/** Lee las medianas de un carácter desde el paquete publicado (datos reales de Make Me a Hanzi). */
export async function medianasDe(page: Page, caracter: string): Promise<number[][][]> {
  return page.evaluate(async (ch) => {
    const response = await fetch('/content/hsk1/caracteres.json');
    const json = (await response.json()) as MedianData;
    return json.characters[ch]?.medians ?? [];
  }, caracter);
}

/** El lienzo de la sesión (Penpot «Lienzo»). */
export function lienzoDe(page: Page): Locator {
  return page.locator('.mz-lienzo').first();
}

/**
 * Dibuja un carácter siguiendo sus medianas. Hanzi Writer usa un cuadro de 1024 unidades
 * con el eje y hacia arriba y un desplazamiento de 124 unidades (CHARACTER_BOUNDS). El lienzo
 * deja un relleno del 6 % de su lado (src/ui/escritura/hanzi-writer-quiz.ts).
 */
export async function dibujarCaracter(page: Page, lienzo: Locator, medianas: number[][][], pasos = 8, desde = 0, hasta = medianas.length): Promise<void> {
  // El cuestionario de Hanzi Writer arranca después de montar el SVG; antes se perdería el trazo.
  await expect(lienzo).toHaveAttribute('data-listo', 'true', { timeout: 10_000 });
  const box = await lienzo.locator('.mz-lienzo__escritura svg').first().boundingBox();
  if (box === null) {
    throw new Error('El lienzo no está visible');
  }
  const PADDING = Math.round(box.width * 0.06);
  const escala = (box.width - 2 * PADDING) / 1024;
  const aPantalla = ([x, y]: number[]): { x: number; y: number } => ({
    x: box.x + PADDING + (x ?? 0) * escala,
    y: box.y + PADDING + (900 - (y ?? 0)) * escala,
  });

  for (const trazo of medianas.slice(desde, hasta)) {
    const puntos = trazo.map(aPantalla);
    const inicio = puntos[0];
    if (inicio === undefined) {
      continue;
    }
    await page.mouse.move(inicio.x, inicio.y);
    await page.mouse.down();
    for (let i = 1; i < puntos.length; i++) {
      const anterior = puntos[i - 1];
      const actual = puntos[i];
      if (anterior === undefined || actual === undefined) {
        continue;
      }
      for (let p = 1; p <= pasos; p++) {
        const t = p / pasos;
        await page.mouse.move(anterior.x + (actual.x - anterior.x) * t, anterior.y + (actual.y - anterior.y) * t);
      }
    }
    await page.mouse.up();
  }
}

/** Deja un único repaso pendiente: el resto de las palabras queda programado a futuro. */
export async function sembrarUnRepaso(page: Page, palabraVencida: string): Promise<void> {
  await sembrarRepasos(page, [palabraVencida]);
}

/** Como sembrarUnRepaso, con varias palabras vencidas a la vez. */
export async function sembrarRepasos(page: Page, palabrasVencidas: readonly string[]): Promise<void> {
  await page.evaluate(async (vencidas) => {
    // RF-15 y ADR-0041: el catálogo incluye HSK 1 a 6.
    const words = { words: [] as { id: string }[] };
    for (const nivel of [1, 2, 3, 4, 5, 6]) {
      const file = (await (await fetch(`/content/hsk${String(nivel)}/palabras.json`)).json()) as { words: { id: string }[] };
      words.words.push(...file.words);
    }
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('memozi');
      req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('cards', 'readwrite');
        const store = tx.objectStore('cards');
        const now = Date.now();
        for (const w of words.words) {
          const vencidaAhora = vencidas.includes(w.id);
          store.put({
            wordId: w.id,
            stage: 'review',
            stability: 3,
            difficulty: 5,
            dueMs: vencidaAhora ? now - 3_600_000 : now + 30 * 86_400_000,
            lastReviewMs: now - 86_400_000,
            reps: 2,
            lapses: 0,
            scheduledDays: 1,
            learningSteps: 0,
          });
        }
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { reject(tx.error ?? new Error('tx')); };
      };
    });
  }, palabrasVencidas);
}

/** Deja pendiente solo una palabra nueva: todas las demás están programadas a futuro. */
export async function sembrarSoloNueva(page: Page, nueva: string): Promise<void> {
  await sembrarSoloNuevas(page, [nueva]);
}

/**
 * Deja pendientes solo estas palabras nuevas; el resto del catálogo queda programado a un año.
 * ADR-0042: se guardan como agregadas desde el diccionario, para que entren aunque su nivel no
 * esté en la práctica.
 */
export async function sembrarSoloNuevas(page: Page, nuevas: readonly string[]): Promise<void> {
  await page.evaluate(async (palabras) => {
    // RF-15 y ADR-0041: el catálogo incluye HSK 1 a 6.
    const words = { words: [] as { id: string }[] };
    for (const nivel of [1, 2, 3, 4, 5, 6]) {
      const file = (await (await fetch(`/content/hsk${String(nivel)}/palabras.json`)).json()) as { words: { id: string }[] };
      words.words.push(...file.words);
    }
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('memozi');
      req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(['cards', 'meta'], 'readwrite');
        const now = Date.now();
        tx.objectStore('meta').put(JSON.stringify(palabras), 'agregadas');
        for (const w of words.words) {
          if (palabras.includes(w.id)) {
            continue;
          }
          tx.objectStore('cards').put({
            wordId: w.id, stage: 'review', stability: 3, difficulty: 5,
            dueMs: now + 365 * 86_400_000, lastReviewMs: now - 86_400_000,
            reps: 2, lapses: 0, scheduledDays: 1, learningSteps: 0,
          });
        }
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { reject(tx.error ?? new Error('tx')); };
      };
    });
  }, nuevas);
}

/** Un trazo recto que no corresponde a ningún trazo de 八 (provoca un error). */
export async function trazarMal(page: Page, lienzo: Locator): Promise<void> {
  const box = await lienzo.boundingBox();
  if (box === null) {
    throw new Error('El lienzo no está visible');
  }
  await page.mouse.move(box.x + 30, box.y + box.height - 40);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(box.x + 30 + i * 18, box.y + box.height - 40 - i * 4);
  }
  await page.mouse.up();
}

/**
 * El título de Inicio: «Hola» la primera vez y «Hola de nuevo» cuando ya hay repasos (H-25 de la
 * revisión del 2026-12-03).
 */
export function saludoInicio(page: Page): Locator {
  return page.getByRole('heading', { level: 1, name: /^Hola( de nuevo)?$/ });
}

/** Abre la aplicación y, si aparece la bienvenida del primer uso, la salta (Penpot «Saltar»). */
export async function abrirInicio(page: Page): Promise<void> {
  await page.goto('/');
  const omitir = page.getByRole('button', { name: 'Saltar' });
  const inicio = saludoInicio(page);
  await omitir.or(inicio).first().waitFor({ state: 'visible' });
  if (await omitir.isVisible()) {
    await omitir.click();
  }
  await inicio.waitFor();
}

/** Abre el diccionario desde la barra de navegación. */
export async function abrirDiccionario(page: Page): Promise<void> {
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('button', { name: 'Diccionario' }).click();
}

/**
 * Pedido n.º 9 y HU-04: al terminar la palabra, la sesión espera en «Continuar» con la calificación
 * y la fecha del próximo repaso (decisión del autor; sin límite de tiempo, RNF-04).
 */
export async function continuar(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Continuar' }).click({ timeout: 15_000 });
}

/**
 * HU-09: siembra repasos de días anteriores (a mediodía local) y la tarjeta de cada palabra, que
 * queda en repaso y vence en tres días.
 */
export async function sembrarHistorial(page: Page, repasos: readonly { wordId: string; diasAtras: number; grade: 'good' | 'hard' | 'again' }[]): Promise<void> {
  await page.evaluate(async (lista) => {
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open('memozi');
      req.onerror = () => { reject(req.error ?? new Error('IndexedDB')); };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(['reviews', 'cards'], 'readwrite');
        const hoy = new Date();
        hoy.setHours(12, 0, 0, 0);
        for (const [i, r] of lista.entries()) {
          const atMs = hoy.getTime() - r.diasAtras * 86_400_000 + i;
          tx.objectStore('reviews').put({
            id: `semilla-${String(i)}`, wordId: r.wordId, atMs, grade: r.grade, errorsByChar: {}, hints: 0,
            durationMs: 1000, deviceId: 'semilla', schedulerVersion: 'fsrs-6',
          });
          tx.objectStore('cards').put({
            wordId: r.wordId, stage: 'review', stability: 3, difficulty: 5, dueMs: Date.now() + 3 * 86_400_000,
            lastReviewMs: atMs, reps: 1, lapses: 0, scheduledDays: 3, learningSteps: 0, helpStage: 'lienzo',
          });
        }
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { reject(tx.error ?? new Error('tx')); };
      };
    });
  }, repasos);
}
