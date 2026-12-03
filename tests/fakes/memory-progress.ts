import type { AtomicChange, ProgressRepository } from '../../src/application/ports';
import type { CardState } from '../../src/domain/card';
import type { Review } from '../../src/domain/review';
import type { SessionRecord } from '../../src/domain/session-record';
import type { Settings } from '../../src/domain/settings';
import type { MetaKey } from '../../src/application/ports';

/** Doble en memoria del puerto ProgressRepository para pruebas del núcleo. */
export class MemoryProgress implements ProgressRepository {
  readonly reviews = new Map<string, Review>();
  readonly cards = new Map<string, CardState>();
  settings: Settings | undefined;
  /** Operaciones de escritura en orden, para comprobar la atomicidad desde el núcleo. */
  readonly writes: string[] = [];

  appendReviews(reviews: readonly Review[]): Promise<number> {
    this.writes.push('appendReviews');
    let added = 0;
    for (const r of reviews) {
      if (!this.reviews.has(r.id)) {
        this.reviews.set(r.id, r);
        added += 1;
      }
    }
    return Promise.resolve(added);
  }
  listReviews(): Promise<Review[]> {
    return Promise.resolve([...this.reviews.values()]);
  }
  listReviewsForWord(wordId: string): Promise<Review[]> {
    return Promise.resolve([...this.reviews.values()].filter((r) => r.wordId === wordId).sort((a, b) => a.atMs - b.atMs));
  }
  recordReview(review: Review, card: CardState): Promise<void> {
    this.writes.push('recordReview');
    if (!this.reviews.has(review.id)) {
      this.reviews.set(review.id, review);
    }
    this.cards.set(card.wordId, card);
    return Promise.resolve();
  }
  /** Una sola escritura: el núcleo no puede dejar el cambio a medias (RNF-06). */
  writeAtomically(change: AtomicChange): Promise<number> {
    this.writes.push('writeAtomically');
    let added = 0;
    for (const r of change.reviews ?? []) {
      if (!this.reviews.has(r.id)) {
        this.reviews.set(r.id, r);
        added += 1;
      }
    }
    for (const card of change.cards ?? []) {
      this.cards.set(card.wordId, card);
    }
    if (change.settings !== undefined) {
      this.settings = change.settings;
    }
    for (const [key, value] of change.meta ?? []) {
      this.meta.set(key, value);
    }
    return Promise.resolve(added);
  }
  getCard(wordId: string): Promise<CardState | undefined> {
    return Promise.resolve(this.cards.get(wordId));
  }
  listCards(): Promise<CardState[]> {
    return Promise.resolve([...this.cards.values()]);
  }
  putCard(card: CardState): Promise<void> {
    this.writes.push('putCard');
    this.cards.set(card.wordId, card);
    return Promise.resolve();
  }
  readonly sessions = new Map<string, SessionRecord>();
  readonly meta = new Map<MetaKey, string>();
  saveSession(record: SessionRecord): Promise<void> {
    this.sessions.set(record.id, record);
    return Promise.resolve();
  }
  listSessions(): Promise<SessionRecord[]> {
    return Promise.resolve([...this.sessions.values()].sort((a, b) => a.startedAtMs - b.startedAtMs));
  }
  getMeta(key: MetaKey): Promise<string | undefined> {
    return Promise.resolve(this.meta.get(key));
  }
  setMeta(key: MetaKey, value: string): Promise<void> {
    this.meta.set(key, value);
    return Promise.resolve();
  }
  getSettings(): Promise<Settings | undefined> {
    return Promise.resolve(this.settings);
  }
  saveSettings(settings: Settings): Promise<void> {
    this.settings = settings;
    return Promise.resolve();
  }
}
