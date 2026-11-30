/**
 * Búsqueda de palabras (HU-10): por carácter, por pinyin sin tonos o por español. Ignora mayúsculas,
 * acentos, espacios y los números de tono. ADR-0032: la ü se escribe como v o u: (como en los teclados
 * de pinyin), el español coincide al inicio de una palabra y los resultados se ordenan por relevancia.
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

/** ADR-0032: en el pinyin, «v» y «u:» son la ü, que sin diéresis se compara como «u». */
function pinyinKey(text: string): string {
  return normalizeForSearch(text.toLowerCase().replace(/u:/gu, 'u').replace(/v/gu, 'u'));
}

/** Palabras de la definición, sin acentos, separadas por un espacio. */
function definitionWords(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w !== '')
    .join(' ');
}

/** ADR-0032: la consulta coincide con el inicio de una palabra de la definición. */
function definitionMatch(definition: string, query: string): 'palabra' | 'inicio' | null {
  const q = definitionWords(query);
  if (q === '') {
    return null;
  }
  const words = ` ${definitionWords(definition)} `;
  if (words.includes(` ${q} `)) {
    return 'palabra';
  }
  return words.includes(` ${q}`) ? 'inicio' : null;
}

/**
 * ADR-0032: menor es más relevante. 0, carácter o pinyin exactos; 1, el carácter contiene la consulta o
 * el pinyin empieza con ella; 2, una palabra de la definición es la consulta; 3, el resto de las
 * coincidencias. Sin coincidencia, Infinity.
 */
export function searchRank(word: Searchable, query: string): number {
  const trimmed = query.trim();
  if (trimmed === '') {
    return 0;
  }
  const q = pinyinKey(trimmed);
  const pinyin = pinyinKey(word.pinyin);
  if (word.simplified === trimmed || (q !== '' && pinyin === q)) {
    return 0;
  }
  if (word.simplified.includes(trimmed) || (q !== '' && pinyin.startsWith(q))) {
    return 1;
  }
  const def = definitionMatch(word.definition, trimmed);
  if (def === 'palabra') {
    return 2;
  }
  return def === 'inicio' || (q !== '' && pinyin.includes(q)) ? 3 : Infinity;
}

export function matchesQuery(word: Searchable, query: string): boolean {
  return searchRank(word, query) !== Infinity;
}
