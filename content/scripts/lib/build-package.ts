import type { CedictIndex } from './cedict';
import type { DictionaryEntry, GraphicsEntry } from './makemeahanzi';
import { toneNumbered } from './pinyin';

/**
 * Arma el paquete de contenido HSK 1 (ADR-0006). Función pura: recibe las fuentes
 * ya leídas y devuelve el paquete más la lista de errores. Si hay errores, el
 * script de generación no escribe nada.
 */

export const DEFINITION_SOURCE = 'Traducción propia a partir de CC-CEDICT (CC BY-SA 4.0)';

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
}

export type HskLevel = 1 | 2 | 3;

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

export interface PackageCharacter {
  readonly strokes: readonly string[];
  readonly medians: GraphicsEntry['medians'];
  readonly radical: string | null;
}

export interface ContentPackage {
  readonly schema: 1;
  readonly version: string;
  readonly level: `HSK${HskLevel}`;
  readonly words: readonly PackageWord[];
  readonly lessons: readonly { readonly number: number; readonly wordIds: readonly string[] }[];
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

export function buildPackage(input: BuildInput): ContentPackage {
  const { rows, errors } = parsePsv(input.psv);
  const characters: Record<string, PackageCharacter> = {};
  const words: PackageWord[] = [];

  for (const row of rows) {
    const reading = toneNumbered(row.pinyin);
    const entries = input.cedict.get(row.simplified);
    if (entries === undefined) {
      errors.push(`${row.simplified}: no está en CC-CEDICT`);
    } else if (!entries.some((entry) => sameReading(entry, reading))) {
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
      characters[ch] ??= {
        strokes: graphic.strokes,
        medians: graphic.medians,
        radical: input.dictionary.get(ch)?.radical ?? null,
      };
    }

    words.push({
      id: row.simplified,
      number: row.number,
      lesson: Math.floor((row.number - 1) / input.lessonSize) + 1,
      simplified: row.simplified,
      pinyin: row.pinyin,
      hsk: 1,
      definitions: { es: { text: row.es, source: DEFINITION_SOURCE } },
      characters: chars,
    });
  }

  const lessonMap = new Map<number, string[]>();
  for (const word of words) {
    const list = lessonMap.get(word.lesson) ?? [];
    list.push(word.id);
    lessonMap.set(word.lesson, list);
  }
  const lessons = [...lessonMap.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, wordIds]) => ({ number, wordIds }));

  return { schema: 1, version: input.version, level: 'HSK1', words, lessons, characters, errors };
}
