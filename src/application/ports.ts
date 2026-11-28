import type { CardState } from '../domain/card';
import type { Grade } from '../domain/grading';
import type { Review } from '../domain/review';
import type { Settings } from '../domain/settings';

/** Puerto del planificador (FSRS). El adaptador vive en src/adapters. */
export interface Scheduler {
  initialState(wordId: string, nowMs: number): CardState;
  schedule(state: CardState, grade: Grade, nowMs: number): CardState;
}

/** Puerto de reloj: permite probar el núcleo con tiempo controlado. */
export interface Clock {
  nowMs(): number;
}

/** Puerto del progreso guardado en el dispositivo (ADR-0001, ADR-0004). */
export interface ProgressRepository {
  /** Agrega repasos que no existan todavía. Devuelve cuántos se agregaron. */
  appendReviews(reviews: readonly Review[]): Promise<number>;
  listReviews(): Promise<Review[]>;
  getCard(wordId: string): Promise<CardState | undefined>;
  putCard(card: CardState): Promise<void>;
  getSettings(): Promise<Settings | undefined>;
  saveSettings(settings: Settings): Promise<void>;
}
