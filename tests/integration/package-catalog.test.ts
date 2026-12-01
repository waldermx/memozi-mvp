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

