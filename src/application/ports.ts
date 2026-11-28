import type { CardState } from '../domain/card';
import type { Grade } from '../domain/grading';

/** Puerto del planificador (FSRS). El adaptador vive en src/adapters. */
export interface Scheduler {
  initialState(wordId: string, nowMs: number): CardState;
  schedule(state: CardState, grade: Grade, nowMs: number): CardState;
}

/** Puerto de reloj: permite probar el núcleo con tiempo controlado. */
export interface Clock {
  nowMs(): number;
}
