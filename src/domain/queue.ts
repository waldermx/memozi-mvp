import type { CardState } from './card';

/**
 * Armado de la cola de una sesión de estudio (HU-03, Figura 3).
 * Primero los repasos vencidos, del más atrasado al más reciente; después las
 * palabras nuevas, en orden de lección, hasta el límite del ritmo. El límite
 * nunca recorta los repasos.
 */

export interface QueueItem {
  readonly wordId: string;
  readonly kind: 'review' | 'new';
}

export interface QueueInput {
  readonly cards: readonly CardState[];
  /** Palabras sin tarjeta, en orden de lección. */
  readonly newWordIds: readonly string[];
  readonly nowMs: number;
  readonly dayEndMs: number;
  /** Límite de palabras nuevas por sesión que fija el ritmo. */
  readonly newPerSession: number;
}

export interface QueueResult {
  readonly items: readonly QueueItem[];
  /** Próximo vencimiento futuro, o null si no queda ninguno. */
  readonly nextDueMs: number | null;
}

export function isDue(_card: CardState, _nowMs: number, _dayEndMs: number): boolean {
  return false;
}

export function buildQueue(input: QueueInput): QueueResult {
  const { cards, newWordIds, nowMs, newPerSession } = input;

  const due = cards
    .filter((c) => c.dueMs <= nowMs)
    .sort((a, b) => a.dueMs - b.dueMs)
    .map<QueueItem>((c) => ({ wordId: c.wordId, kind: 'review' }));

  const knownIds = new Set(cards.map((c) => c.wordId));
  const newItems = newWordIds
    .filter((id) => !knownIds.has(id))
    .slice(0, Math.max(0, newPerSession))
    .map<QueueItem>((id) => ({ wordId: id, kind: 'new' }));

  const futureDues = cards.map((c) => c.dueMs).filter((d) => d > nowMs);
  const nextDueMs = futureDues.length === 0 ? null : Math.min(...futureDues);

  return { items: [...due, ...newItems], nextDueMs };
}
