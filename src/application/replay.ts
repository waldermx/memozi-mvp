import type { CardState, ScheduleState } from '../domain/card';
import { helpStageOf } from '../domain/help-stage';
import { compareReviews, type Review } from '../domain/review';
import type { Scheduler } from './ports';

/**
 * Recalcula el estado de una tarjeta aplicando el planificador a sus repasos en
 * orden cronológico (ADR-0004). Es determinista: no depende del orden de llegada.
 * Devuelve null si la palabra no tiene repasos.
 */
export function replayCard(scheduler: Scheduler, wordId: string, reviews: readonly Review[]): CardState | null {
  const own = reviews.filter((r) => r.wordId === wordId);
  const ordered = [...own].sort(compareReviews);
  const first = ordered[0];
  if (first === undefined) {
    return null;
  }
  const state = ordered.reduce<ScheduleState>(
    (acc, review) => scheduler.schedule(acc, review.grade, review.atMs),
    scheduler.initialState(wordId, first.atMs),
  );
  // Tabla 9 y ADR-0018: la etapa de ayuda se recalcula con la tarjeta.
  return { ...state, helpStage: helpStageOf(ordered) };
}

/**
 * N-09 y ADR-0045: recalcula la tarjeta de cada palabra con repasos, en el orden en que aparece cada
 * palabra por primera vez.
 */
export function replayAll(scheduler: Scheduler, reviews: readonly Review[]): CardState[] {
  const byWord = new Map<string, Review[]>();
  for (const review of reviews) {
    const own = byWord.get(review.wordId);
    if (own === undefined) {
      byWord.set(review.wordId, [review]);
    } else {
      own.push(review);
    }
  }
  return [...byWord].flatMap(([wordId, own]) => replayCard(scheduler, wordId, own) ?? []);
}
