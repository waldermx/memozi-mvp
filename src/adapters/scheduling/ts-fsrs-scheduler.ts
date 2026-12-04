/* eslint-disable @typescript-eslint/no-deprecated -- API heredada de ts-fsrs que fija FSRS-6 de forma explícita; ver ADR-0010. */
import { createEmptyCard, fsrs, Rating, State, type Card, type Grade as FsrsGrade } from 'ts-fsrs';
import type { Scheduler } from '../../application/ports';
import type { CardStage, ScheduleState } from '../../domain/card';
import type { Grade } from '../../domain/grading';

/**
 * Adaptador del puerto Scheduler sobre ts-fsrs (ADR-0003). Es el único archivo
 * que conoce la librería: si cambia la versión o el algoritmo, solo cambia aquí.
 */

const STAGE_FROM_FSRS: Record<State, CardStage> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};

const FSRS_FROM_STAGE: Record<CardStage, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

/** Las notas se asignan automáticamente; «excelente» corresponde a Easy. */
const RATING: Record<Grade, FsrsGrade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

function toScheduleState(wordId: string, card: Card): ScheduleState {
  return {
    wordId,
    stage: STAGE_FROM_FSRS[card.state],
    stability: card.stability,
    difficulty: card.difficulty,
    dueMs: card.due.getTime(),
    lastReviewMs: card.last_review ? card.last_review.getTime() : null,
    reps: card.reps,
    lapses: card.lapses,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
  };
}

function toFsrsCard(state: ScheduleState): Card {
  return {
    due: new Date(state.dueMs),
    stability: state.stability,
    difficulty: state.difficulty,
    scheduled_days: state.scheduledDays,
    learning_steps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    state: FSRS_FROM_STAGE[state.stage],
    ...(state.lastReviewMs === null ? {} : { last_review: new Date(state.lastReviewMs) }),
  };
}

/** ADR-0045: retención objetivo (Eglington y Pavlik, 2020; parámetro inicial sujeto a validación). */
export const TARGET_RETENTION = 0.85;

/**
 * ADR-0045: versión del planificador que se guarda en cada repaso y en el dispositivo. Nombra el
 * algoritmo y la retención; si cambia cualquiera de los dos, las tarjetas se recalculan al arrancar.
 * «fsrs-6» (sin sufijo) fue la retención 0,90 por defecto, de los sprints 1 a 6.
 */
export const SCHEDULER_VERSION = `fsrs-6@r${String(TARGET_RETENTION)}`;

export function createTsFsrsScheduler(requestRetention = TARGET_RETENTION): Scheduler {
  const scheduler = fsrs({ request_retention: requestRetention });
  return {
    initialState(wordId, nowMs) {
      return toScheduleState(wordId, createEmptyCard(new Date(nowMs)));
    },
    schedule(state, grade: Grade, nowMs) {
      const item = scheduler.next(toFsrsCard(state), new Date(nowMs), RATING[grade]);
      return toScheduleState(state.wordId, item.card);
    },
  };
}
