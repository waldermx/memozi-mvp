import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogFromPackage, catalogFromPackages, type PackageWordsFile } from '../../src/adapters/content/package-catalog';
import { createCharacterLoader, type CharactersFile } from '../../src/adapters/content/character-loader';

// HU-01: el catálogo sale del paquete publicado, en orden de lección (Tabla 9: solo lectura).
const DIR = join(import.meta.dirname, '..', '..', 'public', 'content', 'hsk1');
const words = JSON.parse(readFileSync(join(DIR, 'palabras.json'), 'utf8')) as PackageWordsFile;
const chars = JSON.parse(readFileSync(join(DIR, 'caracteres.json'), 'utf8')) as CharactersFile;

describe('catalogFromPackage', () => {
  it('ofrece las 150 palabras con su lección por tema y su definición en español', () => {
    const catalog = catalogFromPackage(words);
    const all = catalog.words();
    expect(all).toHaveLength(150);
    // ADR-0038: 爱 es la primera de la lista oficial, pero va en la lección del clima.
    expect(all[0]).toMatchObject({ id: '爱', lesson: 12, number: 1, pinyin: 'ài', definition: 'amar; querer', lessonTitle: 'El clima' });
    expect(all.find((w) => w.id === '你')).toMatchObject({ lesson: 1, lessonTitle: 'Saludos y disculpas' });
    expect(new Set(all.map((w) => w.lesson)).size).toBe(15);
  });
});

describe('createCharacterLoader', () => {
  it('entrega los trazos y medianas de un carácter en el formato de Hanzi Writer', () => {
    const load = createCharacterLoader(chars);
    const data = load('八');
    expect(data?.strokes.length).toBeGreaterThan(0);
    expect(data?.medians).toHaveLength(data?.strokes.length ?? -1);
    expect(load('no-existe')).toBeUndefined();
  });
});

// RF-15: el catálogo junta los tres niveles; las palabras nuevas salen primero de HSK 1.
describe('catalogFromPackages', () => {
  const level = (n: number): PackageWordsFile =>
    JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'public', 'content', `hsk${String(n)}`, 'palabras.json'), 'utf8')) as PackageWordsFile;

  it('ordena por nivel y luego por lección, y cada palabra sabe su nivel', () => {
    const all = catalogFromPackages([level(3), level(1), level(2)]).words();
    expect(all).toHaveLength(150 + 147 + 298);
    expect(all[0]).toMatchObject({ id: '对不起', level: 1, lesson: 1 });
    expect(all[150]).toMatchObject({ level: 2, lesson: 1 });
    expect(all.at(-1)?.level).toBe(3);
  });
});


// ADR-0051 y N-05 de la revisión del 2026-12-03: el catálogo marca las definiciones que son borrador
// escrito con IA (HSK 2 a 6) a partir de la fuente que publica el paquete; las de HSK 1 son propias.
describe('marca de borrador escrito con IA', () => {
  const level = (n: number): PackageWordsFile =>
    JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'public', 'content', `hsk${String(n)}`, 'palabras.json'), 'utf8')) as PackageWordsFile;

  it('ninguna definición de HSK 1 lleva la marca', () => {
    expect(catalogFromPackage(level(1)).words().filter((w) => w.definitionDraft === true)).toHaveLength(0);
  });

  it.each([2, 3, 4, 5, 6])('todas las definiciones de HSK %i la llevan', (n) => {
    const all = catalogFromPackage(level(n)).words();
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((w) => w.definitionDraft === true)).toBe(true);
  });

  it('la marca depende de la fuente, no del nivel', () => {
    const file: PackageWordsFile = {
      level: 'HSK 1',
      words: [
        { id: 'a', number: 1, hsk: 1, lesson: 1, simplified: 'a', pinyin: 'a', characters: ['a'], definitions: { es: { text: 'x', source: 'Borrador escrito con IA a partir de CC-CEDICT' } } },
        { id: 'b', number: 2, hsk: 1, lesson: 1, simplified: 'b', pinyin: 'b', characters: ['b'], definitions: { es: { text: 'y', source: 'Traducción propia a partir de CC-CEDICT' } } },
        { id: 'c', number: 3, hsk: 1, lesson: 1, simplified: 'c', pinyin: 'c', characters: ['c'], definitions: { es: { text: 'z' } } },
      ],
    };
    const [a, b, c] = catalogFromPackage(file).words();
    expect(a?.definitionDraft).toBe(true);
    expect(b).not.toHaveProperty('definitionDraft');
    expect(c).not.toHaveProperty('definitionDraft');
  });
});
