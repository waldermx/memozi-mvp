import { describe, expect, it } from 'vitest';
import { createLevelCatalog } from '../../src/adapters/content/level-catalog';
import type { PackageWordsFile } from '../../src/adapters/content/package-catalog';
import type { CharactersFile } from '../../src/adapters/content/character-loader';

// ADR-0041: el catálogo junta los seis niveles en orden de nivel; los trazos de HSK 4 a 6 llegan después.
const palabras = (level: number, ids: string[]): PackageWordsFile => ({
  level: `HSK${String(level)}`,
  words: ids.map((id, i) => ({
    id,
    number: i + 1,
    hsk: level as PackageWordsFile['words'][number]['hsk'],
    lesson: 1,
    simplified: id,
    pinyin: 'x',
    characters: Array.from(id),
    definitions: { es: { text: 'def' } },
  })),
});
const trazos = (chars: string[]): CharactersFile => ({
  characters: Object.fromEntries(chars.map((c) => [c, { strokes: ['M 1 1 Z'], medians: [[[1, 1]]], radical: null }])),
});

describe('catálogo de varios niveles (ADR-0041)', () => {
  it('junta las palabras en orden de nivel y los trazos de todos los niveles', () => {
    const catalogo = createLevelCatalog([palabras(4, ['爱情']), palabras(1, ['八'])], [trazos(['爱', '情']), trazos(['八'])]);
    expect(catalogo.words().map((w) => [w.id, w.level])).toEqual([['八', 1], ['爱情', 4]]);
    expect(catalogo.strokes('八')).toBeDefined();
    expect(catalogo.strokes('爱')).toBeDefined();
    expect(catalogo.strokes('猫')).toBeUndefined();
  });

  it('los trazos que llegan después del arranque se agregan sin cambiar las palabras (regla 4)', () => {
    const catalogo = createLevelCatalog([palabras(1, ['八']), palabras(6, ['八成'])], [trazos(['八'])]);
    const antes = catalogo.words();
    expect(catalogo.strokes('成')).toBeUndefined();
    catalogo.addCharacters(trazos(['成']));
    expect(catalogo.strokes('成')).toBeDefined();
    expect(catalogo.strokes('八')).toBeDefined();
    expect(catalogo.words()).toBe(antes);
  });
});
