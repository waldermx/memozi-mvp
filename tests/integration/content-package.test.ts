import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Comprueba el paquete que se publica: 150 palabras HSK 1, lecciones de 10, trazos
// completos para cada carácter y definición en español para cada palabra (HU-01, HU-15).
const DIR = join(import.meta.dirname, '..', '..', 'public', 'content', 'hsk1');
const read = (file: string): unknown => JSON.parse(readFileSync(join(DIR, file), 'utf8'));

interface Words {
  lessons: { number: number; wordIds: string[] }[];
  words: { id: string; simplified: string; pinyin: string; definitions: { es: { text: string } }; characters: string[] }[];
}
interface Chars {
  characters: Record<string, { strokes: string[]; medians: unknown[][] }>;
}

const words = read('palabras.json') as Words;
const chars = read('caracteres.json') as Chars;

describe('paquete HSK 1 publicado', () => {
  it('tiene 150 palabras organizadas en 15 lecciones de 10', () => {
    expect(words.words).toHaveLength(150);
    expect(words.lessons).toHaveLength(15);
    expect(words.lessons.every((l) => l.wordIds.length === 10)).toBe(true);
  });

  it('cada palabra tiene forma, pinyin con tonos y definición en español', () => {
    for (const w of words.words) {
      expect(w.simplified.length).toBeGreaterThan(0);
      expect(w.pinyin.trim()).not.toBe('');
      expect(w.definitions.es.text.trim()).not.toBe('');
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
