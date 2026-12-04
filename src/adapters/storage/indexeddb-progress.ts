import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb';
import type { MetaKey, ProgressRepository } from '../../application/ports';
import type { CardState } from '../../domain/card';
import { helpStageOf } from '../../domain/help-stage';
import { compareReviews, type Review } from '../../domain/review';
import type { SessionRecord } from '../../domain/session-record';
import { normalizeSettings, type Settings } from '../../domain/settings';

/** Adaptador IndexedDB del puerto ProgressRepository (ADR-0001). */

interface MemozDB extends DBSchema {
  reviews: { key: string; value: Review; indexes: { 'by-time': number; 'by-word': string } };
  cards: { key: string; value: CardState };
  settings: { key: string; value: Settings };
  sessions: { key: string; value: SessionRecord; indexes: { 'by-start': number } };
  meta: { key: MetaKey; value: string };
}

const SETTINGS_KEY = 'ajustes';

/**
 * Calcula la etapa de ayuda de las tarjetas que no la tienen, a partir de sus repasos. Corre dentro
 * de la transacción de la migración, que no termina hasta que acaban estas peticiones.
 */
async function addHelpStages(tx: IDBPTransaction<MemozDB, StoreNames<MemozDB>[], 'versionchange'>): Promise<void> {
  const byWord = new Map<string, Review[]>();
  for (const review of await tx.objectStore('reviews').getAll()) {
    byWord.set(review.wordId, [...(byWord.get(review.wordId) ?? []), review]);
  }
  let cursor = await tx.objectStore('cards').openCursor();
  while (cursor !== null) {
    const card = cursor.value as Partial<CardState> & Omit<CardState, 'helpStage'>;
    if (card.helpStage === undefined) {
      await cursor.update({ ...card, helpStage: helpStageOf(byWord.get(card.wordId) ?? []) });
    }
    cursor = await cursor.continue();
  }
}

/** Una tarjeta escrita sin etapa (por otra versión o a mano) se trata como ya aprendida. */
function withHelpStage(card: CardState): CardState {
  return (card as Partial<CardState>).helpStage === undefined ? { ...card, helpStage: 'lienzo' } : card;
}

/** Versión del esquema. v1: borrador. v2: índice de repasos por palabra, sesiones y meta. */
export const SCHEMA_VERSION = 2;

export interface ProgressStore extends ProgressRepository {
  close(): void;
}

/** Avisos de la conexión para la interfaz (H-21). */
export interface StoreNotices {
  /** Otra pestaña con una versión anterior impide actualizar el esquema. */
  readonly bloqueada?: () => void;
  /** Esta conexión se cerró: otra pestaña actualizó el esquema o el navegador la terminó. */
  readonly cerrada?: () => void;
}

export async function openProgressStore(name = 'memozi', avisos: StoreNotices = {}): Promise<ProgressStore> {
  const db: IDBPDatabase<MemozDB> = await openDB<MemozDB>(name, SCHEMA_VERSION, {
    upgrade(database, oldVersion, _newVersion, tx) {
      // Migraciones acumulativas: cada paso lleva el esquema de la versión anterior a la
      // siguiente sin tocar los datos existentes.
      if (oldVersion < 1) {
        const reviews = database.createObjectStore('reviews', { keyPath: 'id' });
        reviews.createIndex('by-time', 'atMs');
        database.createObjectStore('cards', { keyPath: 'wordId' });
        database.createObjectStore('settings');
      }
      if (oldVersion < 2) {
        // Espec. §4.3: recalcular una tarjeta solo con sus repasos.
        tx.objectStore('reviews').createIndex('by-word', 'wordId');
        // Tabla 9: la Sesión se persiste; meta guarda el dispositivo y el último respaldo.
        database.createObjectStore('sessions', { keyPath: 'id' }).createIndex('by-start', 'startedAtMs');
        database.createObjectStore('meta');
        // Tabla 9 y ADR-0018: las tarjetas del borrador no traían la etapa de ayuda.
        void addHelpStages(tx);
      }
    },
    // H-21: otra pestaña con una conexión vieja impide la migración; se avisa en vez de quedarse en
    // «Cargando…». Cuando esa pestaña cierre, la apertura sigue sola.
    blocked() {
      avisos.bloqueada?.();
    },
    // H-21: otra pestaña abre una versión nueva del esquema. Esta conexión se cierra para no
    // bloquearla, y la interfaz pide recargar.
    blocking() {
      db.close();
      avisos.cerrada?.();
    },
    terminated() {
      avisos.cerrada?.();
    },
  });

  return {
    async appendReviews(reviews) {
      const tx = db.transaction('reviews', 'readwrite');
      let added = 0;
      for (const review of reviews) {
        if ((await tx.store.get(review.id)) === undefined) {
          await tx.store.put(review);
          added += 1;
        }
      }
      await tx.done;
      return added;
    },
    async listReviews() {
      return db.getAllFromIndex('reviews', 'by-time');
    },
    async listReviewsForWord(wordId) {
      const reviews = await db.getAllFromIndex('reviews', 'by-word', wordId);
      return reviews.sort(compareReviews);
    },
    async recordReview(review, card) {
      // HU-05 y RNF-06: una sola transacción sobre los dos almacenes. Si la tarjeta falla, la
      // transacción se aborta y el repaso tampoco queda.
      const tx = db.transaction(['reviews', 'cards'], 'readwrite');
      const reviews = tx.objectStore('reviews');
      const cards = tx.objectStore('cards');
      try {
        if ((await reviews.get(review.id)) === undefined) {
          await reviews.put(review);
        }
        await cards.put(card);
      } catch (error: unknown) {
        tx.abort();
        await tx.done.catch(() => undefined);
        throw error;
      }
      await tx.done;
    },
    async writeAtomically(change) {
      // RNF-06, ADR-0016 y ADR-0045: una sola transacción sobre los cuatro almacenes. Si algo falla,
      // la transacción se aborta y no queda nada del cambio.
      const tx = db.transaction(['reviews', 'cards', 'settings', 'meta'], 'readwrite');
      let added = 0;
      try {
        const reviews = tx.objectStore('reviews');
        for (const review of change.reviews ?? []) {
          if ((await reviews.get(review.id)) === undefined) {
            await reviews.put(review);
            added += 1;
          }
        }
        for (const card of change.cards ?? []) {
          await tx.objectStore('cards').put(card);
        }
        if (change.settings !== undefined) {
          await tx.objectStore('settings').put(change.settings, SETTINGS_KEY);
        }
        for (const [key, value] of change.meta ?? []) {
          await tx.objectStore('meta').put(value, key);
        }
      } catch (error: unknown) {
        tx.abort();
        await tx.done.catch(() => undefined);
        throw error;
      }
      await tx.done;
      return added;
    },
    async getCard(wordId) {
      const stored = await db.get('cards', wordId);
      return stored === undefined ? undefined : withHelpStage(stored);
    },
    async listCards() {
      return (await db.getAll('cards')).map(withHelpStage);
    },
    async putCard(card) {
      await db.put('cards', card);
    },
    async saveSession(record) {
      await db.put('sessions', record);
    },
    async listSessions() {
      return db.getAllFromIndex('sessions', 'by-start');
    },
    async getMeta(key) {
      return db.get('meta', key);
    },
    async setMeta(key, value) {
      await db.put('meta', value, key);
    },
    async getSettings() {
      // Los ajustes del borrador no traen fechas por campo (Tabla 9); se normalizan al leer.
      const stored: unknown = await db.get('settings', SETTINGS_KEY);
      return stored === undefined ? undefined : normalizeSettings(stored);
    },
    async saveSettings(settings) {
      await db.put('settings', settings, SETTINGS_KEY);
    },
    close() {
      db.close();
    },
  };
}
