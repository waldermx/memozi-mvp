/**
 * Estado y datos derivados de una palabra para el diccionario (HU-01) y la ficha (HU-10).
 * Todo sale de la tarjeta recalculada (ADR-0004): no se guarda nada aparte.
 */
import type { CardState } from './card';
import { localDayKey, type UtcOffset } from './calendar';

export type WordStatus = 'nuevo' | 'aprendiendo' | 'aprendido';

/** HU-09 cuenta como aprendida la tarjeta en repaso; el diccionario usa la misma regla. */
export function wordStatusOf(card: CardState | undefined): WordStatus {
  if (card === undefined) {
    return 'nuevo';
  }
  return card.stage === 'review' ? 'aprendido' : 'aprendiendo';
}

export interface DictionaryFilter {
  readonly levels: readonly number[];
  readonly statuses: readonly WordStatus[];
}

/** Penpot, Diccionario: los filtros de un mismo grupo se suman y los grupos se combinan. Un grupo vacío no filtra. */
export function filterDictionary<W extends { readonly id: string; readonly level: number }>(
  words: readonly W[],
  filter: DictionaryFilter,
  statusOf: (id: string) => WordStatus,
): W[] {
  return words.filter(
    (w) => (filter.levels.length === 0 || filter.levels.includes(w.level)) && (filter.statuses.length === 0 || filter.statuses.includes(statusOf(w.id))),
  );
}

export type NextReview = { readonly kind: 'sin-estudiar' } | { readonly kind: 'dias'; readonly dias: number };

const DAY_MS = 86_400_000;

/** HU-10: el próximo repaso en días de calendario local (ADR-0017). Lo atrasado toca hoy. */
export function nextReviewOf(card: CardState | undefined, nowMs: number, offset: UtcOffset): NextReview {
  if (card === undefined) {
    return { kind: 'sin-estudiar' };
  }
  const days = (Date.parse(localDayKey(card.dueMs, offset)) - Date.parse(localDayKey(nowMs, offset))) / DAY_MS;
  return { kind: 'dias', dias: Math.max(0, Math.round(days)) };
}

/** Otras palabras del catálogo que contienen el carácter, en su orden. */
export function wordsContaining<W extends { readonly id: string }>(words: readonly W[], character: string, excludeId: string): W[] {
  return words.filter((w) => w.id !== excludeId && w.id.includes(character));
}
