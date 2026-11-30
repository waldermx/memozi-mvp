import type { CardState } from './card';
import type { HelpStage } from './help-stage';

/**
 * Armado de la cola de una sesión de estudio (HU-03, Figura 3).
 * Primero los repasos vencidos, del más atrasado al más reciente; después las
 * palabras nuevas, en orden de lección, hasta el límite del ritmo. El límite
 * nunca recorta los repasos.
 */

export interface QueueItem {
  readonly wordId: string;
  readonly kind: 'review' | 'new';
  /** Etapa de ayuda con la que empieza (Tabla 9); si falta, la decide startingStage. */
  readonly helpStage?: HelpStage;
}

export interface QueueInput {
  readonly cards: readonly CardState[];
  /** Palabras sin tarjeta, en orden de lección. */
  readonly newWordIds: readonly string[];
  readonly nowMs: number;
  /** Último milisegundo del día local del estudiante (ver calendar.ts). */
  readonly dayEndMs: number;
  readonly newPerDay: number;
  readonly newStartedToday?: number;
}

export interface QueueResult {
  readonly items: readonly QueueItem[];
  /** Próximo vencimiento futuro, o null si no queda ninguno. */
  readonly nextDueMs: number | null;
}

/**
 * ¿La tarjeta toca hoy? ADR-0017; Espec. RF-02: «presentar cada día las palabras vencidas». En la etapa
 * de repaso, FSRS programa en días, así que la tarjeta vence durante todo su día local (una que
 * vence a las 15:00 se presenta desde la mañana). En aprendizaje y reaprendizaje los pasos son
 * de minutos y se respeta la hora exacta.
 */
export function isDue(card: CardState, nowMs: number, dayEndMs: number): boolean {
  return card.stage === 'review' ? card.dueMs <= dayEndMs : card.dueMs <= nowMs;
}

export function buildQueue(input: QueueInput): QueueResult {
  const { cards, newWordIds, nowMs, dayEndMs, newPerDay } = input;

  const due = cards
    .filter((c) => isDue(c, nowMs, dayEndMs))
    .sort((a, b) => a.dueMs - b.dueMs)
    .map<QueueItem>((c) => ({ wordId: c.wordId, kind: 'review', helpStage: c.helpStage }));

  const knownIds = new Set(cards.map((c) => c.wordId));
  const newItems = newWordIds
    .filter((id) => !knownIds.has(id))
    .slice(0, Math.max(0, newPerDay))
    .map<QueueItem>((id) => ({ wordId: id, kind: 'new' }));

  const futureDues = cards.filter((c) => !isDue(c, nowMs, dayEndMs)).map((c) => c.dueMs);
  const nextDueMs = futureDues.length === 0 ? null : Math.min(...futureDues);

  return { items: [...due, ...newItems], nextDueMs };
}

export function newWordsStartedOn(_reviews: readonly { readonly wordId: string; readonly atMs: number }[], _dayKey: (ms: number) => string, _today: string): number {
  return 0;
}
