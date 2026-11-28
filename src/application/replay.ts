import type { CardState } from '../domain/card';
import type { Review } from '../domain/review';
import type { Scheduler } from './ports';

/**
 * Recalcula el estado de una tarjeta aplicando el planificador a sus repasos en
 * orden cronológico (ADR-0004). Es determinista: no depende del orden de llegada.
 * Devuelve null si la palabra no tiene repasos.
 */
export function replayCard(scheduler: Scheduler, wordId: string, reviews: readonly Review[]): CardState | null {
  const own = reviews.filter((r) => r.wordId === wordId);
  const ordered = [...own].sort((a, b) => (a.atMs !== b.atMs ? a.atMs - b.atMs : a.id.localeCompare(b.id)));
  const first = ordered[0];
  if (first === undefined) {
    return null;
  }
  return ordered.reduce<CardState>(
    (state, review) => scheduler.schedule(state, review.grade, review.atMs),
    scheduler.initialState(wordId, first.atMs),
  );
}
