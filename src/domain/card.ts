/**
 * Estado de programación de una tarjeta (una por palabra). Es un resultado que se
 * recalcula a partir de sus repasos (ADR-0004); el dominio no sabe cómo se calcula.
 */

export type CardStage = 'new' | 'learning' | 'review' | 'relearning';

export interface CardState {
  readonly wordId: string;
  readonly stage: CardStage;
  readonly stability: number;
  readonly difficulty: number;
  /** Instante de vencimiento en milisegundos desde la época Unix. */
  readonly dueMs: number;
  readonly lastReviewMs: number | null;
  readonly reps: number;
  readonly lapses: number;
  readonly scheduledDays: number;
  readonly learningSteps: number;
}
