import type { CedictIndex } from './cedict';
import type { DictionaryEntry, GraphicsEntry } from './makemeahanzi';
import { toneNumbered } from './pinyin';

/**
 * Arma el paquete de contenido de un nivel HSK (ADR-0006, RF-15). Función pura: recibe las fuentes
 * ya leídas y devuelve el paquete más la lista de errores. Si hay errores, el
 * script de generación no escribe nada.
 */

export const DEFINITION_SOURCE = 'Traducción propia a partir de CC-CEDICT (CC BY-SA 4.0)';
/** ADR-0019 y ADR-0051: las glosas de HSK 2 y 3 se redactaron con asistencia de IA en la sesión. */
export const DRAFT_DEFINITION_SOURCE = 'Borrador de traducción con asistencia de IA a partir de CC-CEDICT (CC BY-SA 4.0), pendiente de revisión del autor';
/** ADR-0037: las glosas de HSK 4 a 6 las escribió un modelo por OpenRouter (content/scripts/borrador-glosas.ts). */
export const AI_DRAFT_DEFINITION_SOURCE = 'Borrador escrito con IA a partir de CC-CEDICT (CC BY-SA 4.0), pendiente de revisión del autor';

export interface BuildInput {
  readonly psv: string;
  readonly cedict: CedictIndex;
  readonly graphics: ReadonlyMap<string, GraphicsEntry>;
  readonly dictionary: ReadonlyMap<string, DictionaryEntry>;
  readonly lessonSize: number;
  readonly version: string;
  /** Nivel HSK del paquete (RF-15). */
  readonly level: HskLevel;
  /** Fuente de las definiciones en español (Tabla 9, Definición). */
  readonly definitionSource: string;
  /** Lista de referencia del nivel: la tabla debe tener exactamente estas palabras. */
  readonly expectedWordIds?: readonly string[];
  /**
   * ADR-0038: lección de cada palabra y título de cada lección. Sin ellas, bloques de
   * `lessonSize` palabras en el orden de la lista (ADR-0011).
   */
  readonly lessons?: { readonly of: ReadonlyMap<string, number>; readonly titles: ReadonlyMap<number, string> };
  /** ADR-0039: significado en español de cada radical. */
  readonly radicalMeanings?: ReadonlyMap<string, string>;
  /** ADR-0039: pista de etimología traducida al español, por carácter. */
  readonly origins?: ReadonlyMap<string, string>;
  /** ADR-0048: significado del carácter solo, en español. */
  readonly characterMeanings?: ReadonlyMap<string, string>;
}

/** RF-15 y ADR-0037: HSK 1 a 3 van precacheados; HSK 4 a 6 se descargan por nivel. */
export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;

const LEVEL_NAMES = { 1: 'HSK1', 2: 'HSK2', 3: 'HSK3', 4: 'HSK4', 5: 'HSK5', 6: 'HSK6' } as const;

export interface PackageWord {
  readonly id: string;
  readonly number: number;
  readonly lesson: number;
  readonly simplified: string;
  readonly pinyin: string;
  readonly hsk: HskLevel;
  readonly definitions: { readonly es: { readonly text: string; readonly source: string } };
  readonly characters: readonly string[];
}

/** ADR-0039: tipo de etimología de Make Me a Hanzi. */
export type EtymologyType = 'pictographic' | 'ideographic' | 'pictophonetic';

export interface PackageCharacter {
  readonly strokes: readonly string[];
  readonly medians: GraphicsEntry['medians'];
  readonly radical: string | null;
  /** ADR-0039: significado del radical en español. */
  readonly radicalMeaning?: string;
  /** ADR-0048: significado del carácter solo, en español. */
  readonly meaning?: string;
  /** ADR-0039: origen del carácter, con la pista en español. */
  readonly etymology?: { readonly type: EtymologyType; readonly hint: string; readonly semantic?: string; readonly phonetic?: string };
}

export interface ContentPackage {
  readonly schema: 1;
  readonly version: string;
  readonly level: `HSK${HskLevel}`;
  readonly words: readonly PackageWord[];
  readonly lessons: readonly { readonly number: number; readonly title?: string; readonly wordIds: readonly string[] }[];
  readonly characters: Readonly<Record<string, PackageCharacter>>;
  readonly errors: readonly string[];
}

interface ParsedLine {
  readonly number: number;
  readonly simplified: string;
  readonly pinyin: string;
  readonly es: string;
}

function parsePsv(psv: string): { rows: ParsedLine[]; errors: string[] } {
  const rows: ParsedLine[] = [];
  const errors: string[] = [];
  for (const line of psv.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') {
      continue;
    }
    const [num, simplified, pinyin, es, ...extra] = line.split('|');
    if (num === undefined || simplified === undefined || pinyin === undefined || es === undefined || extra.length > 0) {
      errors.push(`Línea mal formada: «${line}»`);
      continue;
    }
    rows.push({ number: Number(num), simplified: simplified.trim(), pinyin: pinyin.trim(), es: es.trim() });
  }
  return { rows, errors };
}

const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' });

/** Separa una palabra en caracteres (graphemes), no en unidades UTF-16. */
function graphemes(word: string): string[] {
  return Array.from(segmenter.segment(word), (part) => part.segment);
}

function sameReading(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((syllable, i) => syllable === b[i]);
}

/** La tabla curada debe coincidir con la lista de referencia del nivel: ni faltan ni sobran palabras. */
function checkAgainstList(rows: readonly ParsedLine[], expected: readonly string[] | undefined): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.simplified)) {
      errors.push(`${row.simplified}: palabra repetida en la tabla`);
    }
    seen.add(row.simplified);
  }
  if (expected === undefined) {
    return errors;
  }
  const listed = new Set(expected);
  for (const id of expected) {
    if (!seen.has(id)) {
      errors.push(`${id}: falta en la tabla (está en la lista de referencia)`);
    }
  }
  for (const id of seen) {
    if (!listed.has(id)) {
      errors.push(`${id}: no está en la lista de referencia del nivel`);
    }
  }
  return errors;
}

/**
 * ¿Se puede partir la frase en entradas de CC-CEDICT (de dos o más caracteres o sueltas) cuyas
 * lecturas, en orden, dan la lectura de la tabla? Búsqueda exhaustiva: las frases son cortas.
 */
function readsAsPhrase(cedict: CedictIndex, chars: readonly string[], reading: readonly string[]): boolean {
  if (chars.length < 2) {
    return false;
  }
  const solve = (from: number, syllable: number, whole: boolean): boolean => {
    if (from === chars.length) {
      return syllable === reading.length;
    }
    for (let to = chars.length; to > from; to -= 1) {
      if (whole && from === 0 && to === chars.length) {
        continue;
      }
      const part = chars.slice(from, to).join('');
      const length = to - from;
      const expected = reading.slice(syllable, syllable + length);
      if (cedict.get(part)?.some((entry) => sameReading(entry, expected)) === true && solve(to, syllable + length, whole)) {
        return true;
      }
    }
    return false;
  };
  return solve(0, 0, true);
}

/** ADR-0038: cada palabra con lección, cada lección con título y con palabras, y nada que sobre. */
function checkLessons(
  ids: readonly string[],
  lessonMap: ReadonlyMap<number, readonly string[]>,
  table: NonNullable<BuildInput['lessons']>,
): string[] {
  const errors: string[] = [];
  const inLevel = new Set(ids);
  for (const id of lessonMap.get(0) ?? []) {
    errors.push(`${id}: sin lección (ADR-0038)`);
  }
  for (const id of table.of.keys()) {
    if (!inLevel.has(id)) {
      errors.push(`${id}: está en la tabla de lecciones pero no en el nivel (ADR-0038)`);
    }
  }
  for (const [number, title] of table.titles) {
    if (title.trim() === '') {
      errors.push(`lección ${String(number)}: sin título (ADR-0038)`);
    }
    if (!lessonMap.has(number)) {
      errors.push(`lección ${String(number)}: sin palabras (ADR-0038)`);
    }
  }
  for (const number of lessonMap.keys()) {
    if (number > 0 && !table.titles.has(number)) {
      errors.push(`lección ${String(number)}: sin título (ADR-0038)`);
    }
  }
  return errors;
}

const ETYMOLOGY_TYPES: readonly string[] = ['pictographic', 'ideographic', 'pictophonetic'];

/**
 * ADR-0039 y ADR-0048: los trazos y el radical de Make Me a Hanzi, más el significado del radical,
 * el significado del carácter y el origen en español cuando el generador recibe las tablas. Sin
 * tablas (pruebas antiguas), solo lo primero.
 */
function packageCharacter(ch: string, graphic: GraphicsEntry, input: BuildInput, errors: string[]): PackageCharacter {
  const entry = input.dictionary.get(ch);
  const radical = entry?.radical ?? null;
  const base = { strokes: graphic.strokes, medians: graphic.medians, radical };
  if (input.radicalMeanings === undefined && input.origins === undefined && input.characterMeanings === undefined) {
    return base;
  }
  let radicalMeaning: string | undefined;
  if (radical !== null && input.radicalMeanings !== undefined) {
    radicalMeaning = input.radicalMeanings.get(radical);
    if (radicalMeaning === undefined) {
      errors.push(`${radical} (radical de ${ch}): sin significado (ADR-0039)`);
    }
  }
  let meaning: string | undefined;
  if (input.characterMeanings !== undefined) {
    meaning = input.characterMeanings.get(ch);
    if (meaning === undefined) {
      errors.push(`${ch}: sin significado propio (ADR-0048)`);
    }
  }
  const ety = entry?.etymology;
  let etymology: PackageCharacter['etymology'];
  if (ety?.hint !== undefined && ety.hint.trim() !== '' && ETYMOLOGY_TYPES.includes(ety.type) && input.origins !== undefined) {
    const hint = input.origins.get(ch);
    if (hint === undefined) {
      errors.push(`${ch}: sin traducción del origen (ADR-0039)`);
    } else {
      etymology = {
        type: ety.type as EtymologyType,
        hint,
        ...(ety.type === 'pictophonetic' && ety.semantic !== undefined ? { semantic: ety.semantic } : {}),
        ...(ety.type === 'pictophonetic' && ety.phonetic !== undefined ? { phonetic: ety.phonetic } : {}),
      };
    }
  }
  return {
    ...base,
    ...(radicalMeaning === undefined ? {} : { radicalMeaning }),
    ...(meaning === undefined ? {} : { meaning }),
    ...(etymology === undefined ? {} : { etymology }),
  };
}

export function buildPackage(input: BuildInput): ContentPackage {
  const parsed = parsePsv(input.psv);
  const rows = parsed.rows;
  const errors = [...parsed.errors, ...checkAgainstList(rows, input.expectedWordIds)];
  const characters: Record<string, PackageCharacter> = {};
  const words: PackageWord[] = [];

  for (const row of rows) {
    const reading = toneNumbered(row.pinyin);
    const entries = input.cedict.get(row.simplified);
    if (entries?.some((entry) => sameReading(entry, reading)) === true) {
      // La palabra está en CC-CEDICT con la misma lectura.
    } else if (readsAsPhrase(input.cedict, graphemes(row.simplified), reading)) {
      // Frase que CC-CEDICT no registra completa (打篮球): se valida por partes.
    } else if (entries === undefined) {
      errors.push(`${row.simplified}: no está en CC-CEDICT`);
    } else {
      errors.push(`${row.simplified}: el pinyin «${row.pinyin}» no coincide con CC-CEDICT`);
    }
    if (row.es === '') {
      errors.push(`${row.simplified}: falta la definición en español`);
    }

    const chars = graphemes(row.simplified);
    for (const ch of chars) {
      const graphic = input.graphics.get(ch);
      if (graphic === undefined) {
        errors.push(`${ch} (en ${row.simplified}): sin datos de trazos en Make Me a Hanzi`);
        continue;
      }
      characters[ch] ??= packageCharacter(ch, graphic, input, errors);
    }

    words.push({
      id: row.simplified,
      number: row.number,
      // ADR-0038: la lección por tema; sin tabla, bloques de lessonSize (ADR-0011). Una palabra sin
      // lección queda en la 0 y es un error.
      lesson: input.lessons === undefined ? Math.floor((row.number - 1) / input.lessonSize) + 1 : (input.lessons.of.get(row.simplified) ?? 0),
      simplified: row.simplified,
      pinyin: row.pinyin,
      hsk: input.level,
      // Tabla 9, Definición: idioma, texto y fuente.
      definitions: { es: { text: row.es, source: input.definitionSource } },
      characters: chars,
    });
  }

  const lessonMap = new Map<number, string[]>();
  for (const word of words) {
    const list = lessonMap.get(word.lesson) ?? [];
    list.push(word.id);
    lessonMap.set(word.lesson, list);
  }
  if (input.lessons !== undefined) {
    errors.push(...checkLessons(rows.map((r) => r.simplified), lessonMap, input.lessons));
  }
  const titles = input.lessons?.titles;
  const lessons = [...lessonMap.entries()]
    .filter(([number]) => number > 0)
    .sort(([a], [b]) => a - b)
    .map(([number, wordIds]) => {
      const title = titles?.get(number);
      return title === undefined ? { number, wordIds } : { number, title, wordIds };
    });

  return { schema: 1, version: input.version, level: LEVEL_NAMES[input.level], words, lessons, characters, errors };
}
