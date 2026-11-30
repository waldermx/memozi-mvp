import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { MetaKey, ProgressRepository } from '../../application/ports';
import type { CardState } from '../../domain/card';
import type { Review } from '../../domain/review';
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

/** Versión del esquema. v1: borrador. v2: índice de repasos por palabra, sesiones y meta. */
export const SCHEMA_VERSION = 2;

export interface ProgressStore extends ProgressRepository {
  close(): void;
}

export async function openProgressStore(name = 'memozi'): Promise<ProgressStore> {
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
      }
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
      return reviews.sort((a, b) => a.atMs - b.atMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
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
    async getCard(wordId) {
      return db.get('cards', wordId);
    },
    async listCards() {
      return db.getAll('cards');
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
