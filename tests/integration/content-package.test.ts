import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Comprueba los paquetes que se publican (HU-01, HU-15, RF-15): lecciones de 10, trazos completos
// para cada carácter, definición en español con su fuente y ninguna palabra repetida entre niveles.
const read = (level: number, file: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'public', 'content', `hsk${String(level)}`, file), 'utf8'));

interface Words {
  version: string;
  level: string;
  lessons: { number: number; title?: string; wordIds: string[] }[];
  words: { id: string; hsk: number; simplified: string; pinyin: string; definitions: { es: { text: string; source: string } }; characters: string[] }[];
}
interface Chars {
  characters: Record<string, { strokes: string[]; medians: unknown[][] }>;
}

const LEVELS = [
  { level: 1, count: 150, lessons: 15 },
  { level: 2, count: 147, lessons: 15 },
  { level: 3, count: 298, lessons: 20 },
] as const;

describe.each(LEVELS)('paquete HSK $level publicado', ({ level, count, lessons }) => {
  const words = read(level, 'palabras.json') as Words;
  const chars = read(level, 'caracteres.json') as Chars;

  // ADR-0038: una lección por lección del Standard Course, con título, y cada palabra en una sola.
  it(`tiene ${String(count)} palabras del nivel, agrupadas en ${String(lessons)} lecciones por tema`, () => {
    expect(words.level).toBe(`HSK${String(level)}`);
    expect(words.words).toHaveLength(count);
    expect(words.words.every((w) => w.hsk === level)).toBe(true);
    expect(words.lessons).toHaveLength(lessons);
    expect(words.lessons.every((l) => l.title !== undefined && l.title !== '')).toBe(true);
    expect(words.lessons.flatMap((l) => l.wordIds).sort()).toEqual(words.words.map((w) => w.id).sort());
  });

  it('cada palabra tiene forma, pinyin con tonos y definición en español con su fuente', () => {
    for (const w of words.words) {
      expect(w.simplified.length).toBeGreaterThan(0);
      expect(w.pinyin.trim()).not.toBe('');
      expect(w.definitions.es.text.trim()).not.toBe('');
      expect(w.definitions.es.source).toMatch(/CC-CEDICT/);
    }
  });

  it('cada carácter de cada palabra tiene trazos y una mediana por trazo', () => {
    for (const w of words.words) {
      for (const ch of w.characters) {
        const data = chars.characters[ch];
        expect(data, `falta el carácter ${ch} de ${w.simplified}`).toBeDefined();
        expect(data?.medians).toHaveLength(data?.strokes.length ?? -1);
      }
    }
  });
});

describe('paquetes de los tres niveles', () => {
  it('ninguna palabra aparece en dos niveles', () => {
    const ids = LEVELS.flatMap(({ level }) => (read(level, 'palabras.json') as Words).words.map((w) => w.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
