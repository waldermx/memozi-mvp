import type { ProgressRepository } from '../../src/application/ports';
import type { CardState } from '../../src/domain/card';
import type { Review } from '../../src/domain/review';
import type { Settings } from '../../src/domain/settings';

/** Doble en memoria del puerto ProgressRepository para pruebas del núcleo. */
export class MemoryProgress implements ProgressRepository {
  readonly reviews = new Map<string, Review>();
  readonly cards = new Map<string, CardState>();
  settings: Settings | undefined;

  appendReviews(reviews: readonly Review[]): Promise<number> {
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
  getCard(wordId: string): Promise<CardState | undefined> {
    return Promise.resolve(this.cards.get(wordId));
  }
  listCards(): Promise<CardState[]> {
    return Promise.resolve([...this.cards.values()]);
  }
  putCard(card: CardState): Promise<void> {
    this.cards.set(card.wordId, card);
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
