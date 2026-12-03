import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { openProgressStore } from '../../src/adapters/storage/indexeddb-progress';
import type { CardState } from '../../src/domain/card';
import type { Review } from '../../src/domain/review';
import { DEFAULT_SETTINGS } from '../../src/domain/settings';

// RF-06, HU-05 y RNF-06: el progreso se guarda en el dispositivo, sobrevive a cerrar
// y abrir la base, no duplica repasos y guarda los ajustes.
const review = (id: string, atMs: number): Review => ({
  id,
  wordId: '爱',
  atMs,
  grade: 'good',
  errorsByChar: {},
  hints: 0,
  durationMs: 3000,
  deviceId: 'dispositivo-1',
  schedulerVersion: 'fsrs-6',
});

const card: CardState = {
  wordId: '爱',
  stage: 'review',
  stability: 4.2,
  difficulty: 5.1,
  dueMs: 1_800_000_000_000,
  lastReviewMs: 1_799_000_000_000,
  reps: 3,
  lapses: 0,
  scheduledDays: 4,
  learningSteps: 0,
  helpStage: 'lienzo',
};

describe('almacenamiento IndexedDB del progreso', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('guarda repasos y los devuelve ordenados por fecha', async () => {
    const store = await openProgressStore('memozi-test');
    await store.appendReviews([review('b', 20), review('a', 10)]);
    expect((await store.listReviews()).map((r) => r.id)).toEqual(['a', 'b']);
    store.close();
  });

  it('no duplica un repaso que llega dos veces (idempotencia por identificador)', async () => {
    const store = await openProgressStore('memozi-test');
    expect(await store.appendReviews([review('a', 10)])).toBe(1);
    expect(await store.appendReviews([review('a', 10)])).toBe(0);
    expect(await store.listReviews()).toHaveLength(1);
    store.close();
  });

  it('conserva el progreso al cerrar y volver a abrir la base', async () => {
    const first = await openProgressStore('memozi-test');
    await first.appendReviews([review('a', 10)]);
    await first.putCard(card);
    await first.saveSettings({ ...DEFAULT_SETTINGS, pace: 'intensivo' });
    first.close();

    const second = await openProgressStore('memozi-test');
    expect(await second.listReviews()).toHaveLength(1);
    expect(await second.getCard('爱')).toEqual(card);
    expect((await second.getSettings())?.pace).toBe('intensivo');
    second.close();
  });

  it('devuelve los ajustes predeterminados cuando nunca se guardaron', async () => {
    const store = await openProgressStore('memozi-test');
    expect(await store.getSettings()).toBeUndefined();
    expect(await store.getCard('no-existe')).toBeUndefined();
    store.close();
  });
});

describe('listado de tarjetas', () => {
  it('devuelve todas las tarjetas guardadas, para armar la cola', async () => {
    globalThis.indexedDB = new IDBFactory();
    const store = await openProgressStore('memozi-test');
    await store.putCard(card);
    await store.putCard({ ...card, wordId: '八' });
    expect((await store.listCards()).map((c) => c.wordId).sort()).toEqual(['八', '爱']);
    store.close();
  });
});

describe('guardado atómico (HU-05, RNF-06)', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('guarda el repaso y la tarjeta juntos', async () => {
    const store = await openProgressStore('memozi-test');
    await store.recordReview(review('a', 10), card);
    expect(await store.listReviews()).toHaveLength(1);
    expect(await store.getCard('爱')).toEqual(card);
    store.close();
  });

  it('si la tarjeta no se puede guardar, tampoco queda el repaso', async () => {
    const store = await openProgressStore('memozi-test');
    const sinClave = { ...card, wordId: undefined } as unknown as CardState;
    await expect(store.recordReview(review('a', 10), sinClave)).rejects.toThrow();
    expect(await store.listReviews()).toEqual([]);
    store.close();
  });

  it('no duplica el repaso si llega dos veces', async () => {
    const store = await openProgressStore('memozi-test');
    await store.recordReview(review('a', 10), card);
    await store.recordReview(review('a', 10), card);
    expect(await store.listReviews()).toHaveLength(1);
    store.close();
  });

  it('lista los repasos de una palabra en orden de fecha', async () => {
    const store = await openProgressStore('memozi-test');
    await store.appendReviews([review('b', 20), review('a', 10), { ...review('c', 15), wordId: '八' }]);
    expect((await store.listReviewsForWord('爱')).map((r) => r.id)).toEqual(['a', 'b']);
    store.close();
  });
});

// RNF-06, ADR-0016 y ADR-0045: importar un respaldo y recalcular las tarjetas al cambiar el planificador
// escriben repasos, tarjetas, ajustes y datos del dispositivo en una sola transacción.
describe('escritura atómica de varios almacenes (RNF-06)', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('guarda repasos nuevos, tarjetas, ajustes y datos del dispositivo juntos', async () => {
    const store = await openProgressStore('memozi-test');
    await store.appendReviews([review('a', 10)]);
    const added = await store.writeAtomically({
      reviews: [review('a', 10), review('b', 20)],
      cards: [card],
      settings: { ...DEFAULT_SETTINGS, pace: 'intensivo' },
      meta: [['agregadas', '["八"]'], ['schedulerVersion', 'fsrs-6@r0.85']],
    });
    expect(added).toBe(1);
    expect((await store.listReviews()).map((r) => r.id)).toEqual(['a', 'b']);
    expect(await store.getCard('爱')).toEqual(card);
    expect((await store.getSettings())?.pace).toBe('intensivo');
    expect(await store.getMeta('agregadas')).toBe('["八"]');
    expect(await store.getMeta('schedulerVersion')).toBe('fsrs-6@r0.85');
    store.close();
  });

  it('si una tarjeta no se puede guardar, no queda nada del cambio', async () => {
    const store = await openProgressStore('memozi-test');
    await store.saveSettings(DEFAULT_SETTINGS);
    const sinClave = { ...card, wordId: undefined } as unknown as CardState;
    await expect(store.writeAtomically({
      reviews: [review('a', 10)],
      cards: [card, sinClave],
      settings: { ...DEFAULT_SETTINGS, pace: 'intensivo' },
      meta: [['schedulerVersion', 'fsrs-6@r0.85']],
    })).rejects.toThrow();
    expect(await store.listReviews()).toEqual([]);
    expect(await store.getCard('爱')).toBeUndefined();
    expect((await store.getSettings())?.pace).toBe(DEFAULT_SETTINGS.pace);
    expect(await store.getMeta('schedulerVersion')).toBeUndefined();
    store.close();
  });
});

describe('sesiones y datos del dispositivo (Tabla 9)', () => {
  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('guarda las sesiones y las devuelve por fecha de inicio', async () => {
    const store = await openProgressStore('memozi-test');
    const base = { endedAtMs: 0, newWordIds: [], reviewedWordIds: ['a'], attempts: 1, firstTryCorrect: 1 };
    await store.saveSession({ ...base, id: 's2', startedAtMs: 20 });
    await store.saveSession({ ...base, id: 's1', startedAtMs: 10 });
    expect((await store.listSessions()).map((s) => s.id)).toEqual(['s1', 's2']);
    store.close();
  });

  it('guarda el identificador del dispositivo y la fecha del último respaldo', async () => {
    const first = await openProgressStore('memozi-test');
    await first.setMeta('deviceId', 'disp-1');
    await first.setMeta('lastBackupMs', '1700000000000');
    first.close();
    const second = await openProgressStore('memozi-test');
    expect(await second.getMeta('deviceId')).toBe('disp-1');
    expect(await second.getMeta('lastBackupMs')).toBe('1700000000000');
    second.close();
  });
});


// Una instalación del borrador (esquema v1) debe abrir con el esquema nuevo sin perder nada.
describe('migración del esquema v1 al actual', () => {
  it('conserva repasos, tarjetas y ajustes, y agrega los índices y almacenes nuevos', async () => {
    globalThis.indexedDB = new IDBFactory();
    const { openDB } = await import('idb');
    const v1 = await openDB('memozi-test', 1, {
      upgrade(database) {
        const reviews = database.createObjectStore('reviews', { keyPath: 'id' });
        reviews.createIndex('by-time', 'atMs');
        database.createObjectStore('cards', { keyPath: 'wordId' });
        database.createObjectStore('settings');
      },
    });
    await v1.put('reviews', review('a', 10));
    await v1.put('reviews', { ...review('b', 5), wordId: '八', grade: 'again' });
    // El borrador no guardaba la etapa de ayuda.
    const cardV1: Omit<CardState, 'helpStage'> & { helpStage?: unknown } = { ...card };
    delete cardV1.helpStage;
    await v1.put('cards', cardV1);
    await v1.put('cards', { ...cardV1, wordId: '八', reps: 1 });
    await v1.put('settings', { pace: 'intensivo', theme: 'calma', dominantHand: 'izquierda', textSize: 'normal' }, 'ajustes');
    v1.close();

    const store = await openProgressStore('memozi-test');
    expect((await store.listReviews()).map((r) => r.id)).toEqual(['b', 'a']);
    expect((await store.listReviewsForWord('爱')).map((r) => r.id)).toEqual(['a']);
    expect(await store.getCard('爱')).toEqual(card);
    // Tabla 9 y ADR-0018: la migración calcula la etapa de ayuda desde los repasos.
    expect((await store.getCard('八'))?.helpStage).toBe('contorno');
    const settings = await store.getSettings();
    expect(settings?.pace).toBe('intensivo');
    // ADR-0028: la mano dominante ya no es un ajuste y se descarta al leer.
    expect(settings !== undefined && 'dominantHand' in settings).toBe(false);
    expect(settings?.updatedAtMs.pace).toBe(0);
    expect(await store.listSessions()).toEqual([]);
    expect(await store.getMeta('deviceId')).toBeUndefined();
    store.close();
  });
});

// H-21 de la revisión del 2026-12-03: con dos pestañas abiertas, una actualización del esquema no
// debe quedarse colgada en «Cargando…». La pestaña vieja cierra su conexión y avisa; la nueva avisa
// mientras espera.
describe('dos pestañas y un cambio de esquema (H-21)', () => {
  it('la pestaña abierta cierra su conexión y avisa cuando otra abre una versión nueva', async () => {
    globalThis.indexedDB = new IDBFactory();
    const { openDB } = await import('idb');
    let cerrada = 0;
    await openProgressStore('memozi-test', { cerrada: () => { cerrada += 1; } });
    const nueva = await openDB('memozi-test', 99);
    expect(cerrada).toBe(1);
    nueva.close();
  });

  it('la pestaña nueva avisa mientras otra conexión vieja la bloquea', async () => {
    globalThis.indexedDB = new IDBFactory();
    const { openDB } = await import('idb');
    // Una pestaña con el esquema v1 que no cierra su conexión.
    const vieja = await openDB('memozi-test', 1, {
      upgrade(database) {
        database.createObjectStore('reviews', { keyPath: 'id' }).createIndex('by-time', 'atMs');
        database.createObjectStore('cards', { keyPath: 'wordId' });
        database.createObjectStore('settings');
      },
    });
    let bloqueada = 0;
    const abriendo = openProgressStore('memozi-test', { bloqueada: () => { bloqueada += 1; vieja.close(); } });
    const store = await abriendo;
    expect(bloqueada).toBe(1);
    store.close();
  });
});
