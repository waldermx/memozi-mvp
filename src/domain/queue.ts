import type { CardState } from './card';
import type { HelpStage } from './help-stage';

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
  /** ADR-0026: palabras nuevas por día local que fija el ritmo (ADR-0011). */
  readonly newPerDay: number;
  /** ADR-0026: palabras nuevas ya empezadas hoy; descuentan del cupo. */
  readonly newStartedToday?: number;
  /** ADR-0028: etapa con la que empiezan las palabras nuevas (nivel de ayuda elegido). */
  readonly newHelpStage?: HelpStage;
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
  const { cards, newWordIds, nowMs, dayEndMs, newPerDay, newStartedToday = 0, newHelpStage } = input;

  const due = cards
    .filter((c) => isDue(c, nowMs, dayEndMs))
    .sort((a, b) => a.dueMs - b.dueMs)
    // §3.4: el repaso se escribe de memoria, en blanco, sea cual sea la etapa de la tarjeta.
    .map<QueueItem>((c) => ({ wordId: c.wordId, kind: 'review', helpStage: 'lienzo' }));

  const knownIds = new Set(cards.map((c) => c.wordId));
  const newItems = newWordIds
    .filter((id) => !knownIds.has(id))
    .slice(0, Math.max(0, newPerDay - newStartedToday))
    .map<QueueItem>((id) => (newHelpStage === undefined ? { wordId: id, kind: 'new' } : { wordId: id, kind: 'new', helpStage: newHelpStage }));

  const futureDues = cards.filter((c) => !isDue(c, nowMs, dayEndMs)).map((c) => c.dueMs);
  const nextDueMs = futureDues.length === 0 ? null : Math.min(...futureDues);

  return { items: [...due, ...newItems], nextDueMs };
}

/**
 * ADR-0026: palabras cuyo primer repaso registrado cae en el día local `today`. Una palabra nueva
 * empezada y abandonada antes del lienzo en blanco no deja repaso (Tabla 6), así que no cuenta.
 */
export function newWordsStartedOn(reviews: readonly { readonly wordId: string; readonly atMs: number }[], dayKey: (ms: number) => string, today: string): number {
  const first = new Map<string, number>();
  for (const r of reviews) {
    first.set(r.wordId, Math.min(first.get(r.wordId) ?? Infinity, r.atMs));
  }
  return [...first.values()].filter((atMs) => dayKey(atMs) === today).length;
}
