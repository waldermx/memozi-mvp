import type { CardState } from './card';
import { endOfLocalDayMs, type UtcOffset } from './calendar';
import type { HelpStage } from './help-stage';
import type { Review } from './review';

/**
 * Armado de la cola de una sesión de estudio (HU-03, Figura 3).
 * Primero los repasos vencidos, del más atrasado al más reciente; después las
 * palabras nuevas, en orden de lección, hasta lo que falte del cupo diario del
 * ritmo (ADR-0026). El límite nunca recorta los repasos.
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
  readonly utcOffset: UtcOffset;
  /** Palabras cuyo último intento quedó en «otra vez» al interrumpir una sesión. */
  readonly retryWordIds?: ReadonlySet<string>;
  /** ADR-0026: palabras nuevas por día local que fija el ritmo (ADR-0011). */
  readonly newPerDay: number;
  /** ADR-0026: palabras nuevas ya empezadas hoy; descuentan del cupo. */
  readonly newStartedToday?: number;
}

export interface QueueResult {
  readonly items: readonly QueueItem[];
  /** Próximo vencimiento futuro, o null si no queda ninguno. */
  readonly nextDueMs: number | null;
}

/**
 * Disponibilidad diaria sin alterar el estado FSRS: una tarjeta trabajada no vuelve a estar
 * disponible hasta el día local siguiente, incluso si FSRS calculó un intervalo de minutos.
 */
export function availableAtMs(card: CardState, offset: UtcOffset, retry = false): number {
  if (retry && card.lastReviewMs !== null) { return card.lastReviewMs; }
  return card.lastReviewMs === null ? card.dueMs : Math.max(card.dueMs, endOfLocalDayMs(card.lastReviewMs, offset) + 1);
}

/** Los vencimientos de todas las etapas se presentan desde el inicio de su día local. */
export function isDue(card: CardState, dayEndMs: number, offset: UtcOffset, retry = false): boolean {
  return availableAtMs(card, offset, retry) <= dayEndMs;
}

/** El mismo desempate que replayCard, también si dos intentos tienen el mismo milisegundo. */
export function pendingRetries(reviews: readonly Review[]): Set<string> {
  const latest = new Map<string, Review>();
  for (const review of reviews) {
    const previous = latest.get(review.wordId);
    if (previous === undefined || review.atMs > previous.atMs || (review.atMs === previous.atMs && review.id.localeCompare(previous.id) > 0)) {
      latest.set(review.wordId, review);
    }
  }
  return new Set([...latest.values()].filter((review) => review.grade === 'again').map((review) => review.wordId));
}

export function buildQueue(input: QueueInput): QueueResult {
  const { cards, newWordIds, dayEndMs, utcOffset, newPerDay, newStartedToday = 0, retryWordIds = new Set<string>() } = input;
  const available = (card: CardState): number => availableAtMs(card, utcOffset, retryWordIds.has(card.wordId));

  const due = cards
    .filter((c) => available(c) <= dayEndMs)
    .sort((a, b) => available(a) - available(b))
    // §3.4: el repaso se escribe de memoria, en blanco, sea cual sea la etapa de la tarjeta.
    .map<QueueItem>((c) => ({ wordId: c.wordId, kind: 'review', helpStage: 'lienzo' }));

  const knownIds = new Set(cards.map((c) => c.wordId));
  const newItems = newWordIds
    .filter((id) => !knownIds.has(id))
    .slice(0, Math.max(0, newPerDay - newStartedToday))
    .map<QueueItem>((id) => ({ wordId: id, kind: 'new' }));

  const futureDues = cards.map(available).filter((due) => due > dayEndMs);
  const nextDueMs = futureDues.length === 0 ? null : Math.min(...futureDues);

  return { items: [...due, ...newItems], nextDueMs };
}

/**
 * ADR-0026: palabras cuyo primer repaso registrado cae en el día local `today`. Una palabra nueva
 * empezada y abandonada antes del lienzo en blanco no deja repaso (Tabla 6), así que no cuenta.
 */
export function newWordsStartedOn(reviews: readonly { readonly wordId: string; readonly atMs: number; readonly origen?: 'omitida' }[], dayKey: (ms: number) => string, today: string): number {
  const first = new Map<string, { readonly atMs: number; readonly origen?: 'omitida' }>();
  for (const r of reviews) {
    const previous = first.get(r.wordId);
    if (previous === undefined || r.atMs < previous.atMs) { first.set(r.wordId, r); }
  }
  return [...first.values()].filter((r) => r.origen !== 'omitida' && dayKey(r.atMs) === today).length;
}
