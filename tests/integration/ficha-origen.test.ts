import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCedict } from '../../content/scripts/lib/cedict';
import { parseDictionary, parseGraphics } from '../../content/scripts/lib/makemeahanzi';
import { buildPackage } from '../../content/scripts/lib/build-package';
import { parseOrigen, parseRadicales, parseSignificados } from '../../content/scripts/lib/ficha';
import { createCharacterLoader, type CharactersFile } from '../../src/adapters/content/character-loader';

// ADR-0039 y ADR-0048: el significado del carácter, el radical con su significado y el «Origen» de
// cada carácter, en tablas propias que el generador agrega a caracteres.json; falla si a un radical,
// a una pista o a un carácter les falta su texto.

describe('tablas de la ficha (ADR-0039 y ADR-0048)', () => {
  it('lee el significado de cada radical y rechaza el que trae chino o está vacío', () => {
    const { radicales, errors } = parseRadicales('# cabecera\n女|mujer\n口|boca\n氵|agua 水\n讠|\n');
    expect(radicales.get('女')).toBe('mujer');
    expect(radicales.has('氵')).toBe(false);
    expect(errors).toEqual(['radicales:4: 氵 tiene chino en el significado', 'radicales:5: línea mal formada']);
  });

  it('lee la pista traducida de cada carácter y rechaza las repetidas', () => {
    const { origen, errors } = parseOrigen('好|Una mujer 女 con un hijo 子\n喝|boca\n喝|boca');
    expect(origen.get('好')).toBe('Una mujer 女 con un hijo 子');
    expect(errors).toEqual(['origen:3: 喝 repetido']);
  });

  it('lee el significado de cada carácter y rechaza el que trae chino, pinyin o está repetido', () => {
    const { significados, errors } = parseSignificados('好|bueno; querer\n喝|beber\n喝|tomar\n七|bueno 好\n八|bā\n');
    expect(significados.get('好')).toBe('bueno; querer');
    expect(significados.get('喝')).toBe('beber');
    expect(errors).toEqual(['significados:3: 喝 repetido', 'significados:4: 七 tiene chino en el significado', 'significados:5: 八 tiene pinyin en el significado']);
  });

  it('acepta acentos del español y rechaza pinyin con número', () => {
    const { significados, errors } = parseSignificados('茶|té; planta del té\n爸|papá; padre\n年|nian1\n');
    expect(significados.get('茶')).toBe('té; planta del té');
    expect(significados.get('爸')).toBe('papá; padre');
    expect(errors).toEqual(['significados:3: 年 tiene pinyin en el significado']);
  });
});

describe('buildPackage con radical y origen (ADR-0039)', () => {
  const cedict = parseCedict(['好 好 [hao3] /good/', '喝 喝 [he1] /to drink/', '七 七 [qi1] /seven/'].join('\n'));
  const graphics = parseGraphics(['好', '喝', '七'].map((c) => JSON.stringify({ character: c, strokes: ['M 1 1 Z'], medians: [[[1, 1]]] })).join('\n'));
  const dictionary = parseDictionary(
    [
      { character: '好', radical: '女', etymology: { type: 'ideographic', hint: 'A woman 女 with a son 子' } },
      { character: '喝', radical: '口', etymology: { type: 'pictophonetic', phonetic: '曷', semantic: '口', hint: 'mouth' } },
      { character: '七', radical: '一' },
    ]
      .map((x) => JSON.stringify(x))
      .join('\n'),
  );
  const base = { psv: '1|好|hǎo|bueno\n2|喝|hē|beber\n3|七|qī|siete', cedict, graphics, dictionary, lessonSize: 10, version: '1.2.0', level: 1 as const, definitionSource: 'x' };
  const radicalMeanings = new Map([['女', 'mujer'], ['口', 'boca'], ['一', 'uno']]);
  const origins = new Map([['好', 'Una mujer 女 con un hijo 子'], ['喝', 'boca']]);

  it('cada carácter lleva el significado de su radical y, si tiene pista, su origen en español', () => {
    const r = buildPackage({ ...base, radicalMeanings, origins });
    expect(r.errors).toEqual([]);
    expect(r.characters['好']).toMatchObject({ radical: '女', radicalMeaning: 'mujer', etymology: { type: 'ideographic', hint: 'Una mujer 女 con un hijo 子' } });
    expect(r.characters['喝']).toMatchObject({ radicalMeaning: 'boca', etymology: { type: 'pictophonetic', semantic: '口', phonetic: '曷', hint: 'boca' } });
    expect(r.characters['七']).toMatchObject({ radical: '一', radicalMeaning: 'uno' });
    expect(r.characters['七']).not.toHaveProperty('etymology');
  });

  it('falla si a un radical le falta significado o a una pista su traducción', () => {
    const r = buildPackage({ ...base, radicalMeanings: new Map([['女', 'mujer'], ['一', 'uno']]), origins: new Map([['喝', 'boca']]) });
    expect(r.errors).toEqual(expect.arrayContaining(['口 (radical de 喝): sin significado (ADR-0039)', '好: sin traducción del origen (ADR-0039)']));
  });
});

describe('buildPackage con el significado del carácter (ADR-0048)', () => {
  const cedict = parseCedict(['好 好 [hao3] /good/', '喝 喝 [he1] /to drink/', '七 七 [qi1] /seven/'].join('\n'));
  const graphics = parseGraphics(['好', '喝', '七'].map((c) => JSON.stringify({ character: c, strokes: ['M 1 1 Z'], medians: [[[1, 1]]] })).join('\n'));
  const dictionary = parseDictionary(['好', '喝', '七'].map((c) => JSON.stringify({ character: c, radical: '口' })).join('\n'));
  const base = { psv: '1|好|hǎo|bueno\n2|喝|hē|beber\n3|七|qī|siete', cedict, graphics, dictionary, lessonSize: 10, version: '1.2.0', level: 1 as const, definitionSource: 'x' };

  it('cada carácter lleva su significado solo, además del radical', () => {
    const r = buildPackage({
      ...base,
      radicalMeanings: new Map([['口', 'boca']]),
      characterMeanings: new Map([['好', 'bueno; querer'], ['喝', 'beber'], ['七', 'siete']]),
    });
    expect(r.errors).toEqual([]);
    expect(r.characters['好']).toMatchObject({ meaning: 'bueno; querer', radicalMeaning: 'boca' });
    expect(r.characters['七']).toMatchObject({ meaning: 'siete' });
  });

  it('falla si a un carácter le falta su significado', () => {
    const r = buildPackage({
      ...base,
      radicalMeanings: new Map([['口', 'boca']]),
      characterMeanings: new Map([['好', 'bueno; querer'], ['喝', 'beber']]),
    });
    expect(r.errors).toEqual(expect.arrayContaining(['七: sin significado propio (ADR-0048)']));
  });
});

describe('cargador de caracteres con radical y origen (ADR-0039 y ADR-0048)', () => {
  it('entrega el significado del carácter, el del radical y el origen a la ficha', () => {
    const file: CharactersFile = {
      characters: {
        喝: { strokes: ['M'], medians: [[[1, 1]]], radical: '口', radicalMeaning: 'boca', meaning: 'beber', etymology: { type: 'pictophonetic', semantic: '口', phonetic: '曷', hint: 'boca' } },
      },
    };
    expect(createCharacterLoader(file)('喝')).toMatchObject({
      radical: '口',
      radicalMeaning: 'boca',
      meaning: 'beber',
      etymology: { type: 'pictophonetic', semantic: '口', phonetic: '曷', hint: 'boca' },
    });
  });
});

// H-07 de la revisión del 2026-12-03 y ADR-0051 (regla 3): cinco errores de la muestra se corrigen a
// mano en la tabla y llegan al paquete publicado de todos los niveles donde aparece el carácter.
describe('correcciones a mano de la muestra revisada (H-07, ADR-0051)', () => {
  const nivel = (n: number): CharactersFile =>
    JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'public', 'content', `hsk${String(n)}`, 'caracteres.json'), 'utf8')) as CharactersFile;
  const datos = (c: string): ReturnType<ReturnType<typeof createCharacterLoader>>[] =>
    [1, 2, 3, 4, 5, 6].map((n) => createCharacterLoader(nivel(n))(c)).filter((d) => d !== undefined);
  const PROHIBIDO: readonly [string, RegExp][] = [['子', /semilla|huevo/], ['菜', /malo/], ['北', /derrotado/], ['车', /tornear/]];

  it.each(PROHIBIDO)('el significado de %s ya no trae el sentido que confunde', (c, mal) => {
    const tabla = parseSignificados(readFileSync(join(import.meta.dirname, '..', '..', 'content', 'data', 'significados.psv'), 'utf8')).significados;
    expect(tabla.get(c)).not.toMatch(mal);
    const publicados = datos(c);
    expect(publicados.length).toBeGreaterThan(0);
    for (const d of publicados) {
      expect(d?.meaning).toBe(tabla.get(c));
    }
  });

  it('子 se explica también como sufijo (ADR-0048)', () => {
    expect(datos('子')[0]?.meaning).toMatch(/sufijo/);
  });

  it('el origen de 墨 habla de tinta, no de tiza', () => {
    const publicados = datos('墨');
    expect(publicados.length).toBeGreaterThan(0);
    for (const d of publicados) {
      expect(d?.etymology?.hint).toMatch(/^Tinta /);
    }
  });
});
