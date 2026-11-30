/** Estado y datos derivados de una palabra para el diccionario y la ficha (esqueleto). */
import type { CardState } from './card';
import type { UtcOffset } from './calendar';
export type WordStatus = 'nuevo' | 'aprendiendo' | 'aprendido';
export function wordStatusOf(_card: CardState | undefined): WordStatus {
  return 'nuevo';
}
export interface DictionaryFilter {
  readonly levels: readonly number[];
  readonly statuses: readonly WordStatus[];
}
export function filterDictionary<W extends { readonly id: string; readonly level: number }>(words: readonly W[], _filter: DictionaryFilter, _statusOf: (id: string) => WordStatus): W[] {
  return [...words];
}
export type NextReview = { readonly kind: 'sin-estudiar' } | { readonly kind: 'dias'; readonly dias: number };
export function nextReviewOf(_card: CardState | undefined, _nowMs: number, _offset: UtcOffset): NextReview {
  return { kind: 'sin-estudiar' };
}
export function wordsContaining<W extends { readonly id: string }>(_words: readonly W[], _character: string, _excludeId: string): W[] {
  return [];
}
