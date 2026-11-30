import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ProgressRepository } from '../../application/ports';
import type { CardState } from '../../domain/card';
import type { Review } from '../../domain/review';
import type { Settings } from '../../domain/settings';

/** Adaptador IndexedDB del puerto ProgressRepository (ADR-0001). */

interface MemozDB extends DBSchema {
  reviews: { key: string; value: Review; indexes: { 'by-time': number } };
  cards: { key: string; value: CardState };
  settings: { key: string; value: Settings };
}

const SETTINGS_KEY = 'ajustes';

export interface ProgressStore extends ProgressRepository {
  close(): void;
}

export async function openProgressStore(name = 'memozi'): Promise<ProgressStore> {
  const db: IDBPDatabase<MemozDB> = await openDB<MemozDB>(name, 1, {
    upgrade(database) {
      const reviews = database.createObjectStore('reviews', { keyPath: 'id' });
      reviews.createIndex('by-time', 'atMs');
      database.createObjectStore('cards', { keyPath: 'wordId' });
      database.createObjectStore('settings');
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
      return (await db.getAllFromIndex('reviews', 'by-time')).filter((r) => r.wordId === wordId);
    },
    async recordReview(review, card) {
      await db.put('reviews', review);
      await db.put('cards', card);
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
    async getSettings() {
      return db.get('settings', SETTINGS_KEY);
    },
    async saveSettings(settings) {
      await db.put('settings', settings, SETTINGS_KEY);
    },
    close() {
      db.close();
    },
  };
}
