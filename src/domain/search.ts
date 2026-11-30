/**
 * Búsqueda de palabras (HU-10): por carácter, por pinyin sin tonos o por español.
 * Ignora mayúsculas, acentos, espacios y los números de tono.
 */

export interface Searchable {
  readonly simplified: string;
  readonly pinyin: string;
  readonly definition: string;
}

/** Quita acentos y marcas, pasa a minúsculas y deja solo letras, números y caracteres chinos. */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\s\d]/gu, '');
}

export function matchesQuery(word: Searchable, query: string): boolean {
  const trimmed = query.trim();
  if (trimmed === '') {
    return true;
  }
  if (word.simplified.includes(trimmed)) {
    return true;
  }
  const q = normalizeForSearch(trimmed);
  return normalizeForSearch(word.pinyin).includes(q) || normalizeForSearch(word.definition).includes(q);
}

/** Esqueleto (sprint 5, rojo): ADR-0032. */
export function searchRank(_word: Searchable, _query: string): number {
  return 0;
}
