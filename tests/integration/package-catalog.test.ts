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
  it('ofrece las 150 palabras en orden de lección con su definición en español', () => {
    const catalog = catalogFromPackage(words);
    const all = catalog.words();
    expect(all).toHaveLength(150);
    expect(all[0]).toMatchObject({ id: '爱', lesson: 1, number: 1, pinyin: 'ài', definition: 'amar; querer' });
    expect(all.at(-1)?.lesson).toBe(15);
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
    expect(all[0]).toMatchObject({ id: '爱', level: 1 });
    expect(all[150]).toMatchObject({ level: 2, lesson: 1 });
    expect(all.at(-1)?.level).toBe(3);
  });
});

