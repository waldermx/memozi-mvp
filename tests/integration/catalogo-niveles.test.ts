import { describe, expect, it } from 'vitest';
import { createLevelCatalog } from '../../src/adapters/content/level-catalog';
import type { PackageWordsFile } from '../../src/adapters/content/package-catalog';
import type { CharactersFile } from '../../src/adapters/content/character-loader';

// ADR-0037, regla 6: al terminar una descarga, el nivel se agrega al catálogo sin recargar la
// página; al borrarlo se quita. El catálogo cambia de identidad para que la interfaz lo note.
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

describe('catálogo con niveles que se agregan y se quitan (ADR-0037)', () => {
  it('agrega un nivel descargado en orden de nivel y lo quita al borrarlo', () => {
    const catalogo = createLevelCatalog([{ words: palabras(1, ['八']), characters: trazos(['八']) }]);
    const antes = catalogo.words();
    expect(catalogo.strokes('爱')).toBeUndefined();

    catalogo.add({ words: palabras(4, ['爱情']), characters: trazos(['爱', '情']) });
    expect(catalogo.words()).not.toBe(antes);
    expect(catalogo.words().map((w) => [w.id, w.level])).toEqual([['八', 1], ['爱情', 4]]);
    expect(catalogo.strokes('爱')).toBeDefined();
    expect(catalogo.levels()).toEqual([1, 4]);

    catalogo.remove(4);
    expect(catalogo.words().map((w) => w.id)).toEqual(['八']);
    expect(catalogo.strokes('爱')).toBeUndefined();
  });

  it('no quita los trazos de un carácter que sigue en otro nivel', () => {
    const catalogo = createLevelCatalog([{ words: palabras(1, ['八']), characters: trazos(['八']) }]);
    catalogo.add({ words: palabras(5, ['八成']), characters: trazos(['八', '成']) });
    catalogo.remove(5);
    expect(catalogo.strokes('八')).toBeDefined();
  });
});
