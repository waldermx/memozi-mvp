import { describe, expect, it } from 'vitest';
import { parseCedict } from '../../content/scripts/lib/cedict';
import { parseDictionary, parseGraphics } from '../../content/scripts/lib/makemeahanzi';
import { buildPackage } from '../../content/scripts/lib/build-package';
import { parseOrigen, parseRadicales } from '../../content/scripts/lib/ficha';
import { createCharacterLoader, type CharactersFile } from '../../src/adapters/content/character-loader';

// ADR-0039: el radical con su significado y el «Origen» de cada carácter, en tablas propias que el
// generador agrega a caracteres.json; falla si a un radical o a una pista les falta traducción.

describe('tablas de la ficha (ADR-0039)', () => {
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

describe('cargador de caracteres con radical y origen (ADR-0039)', () => {
  it('entrega el significado del radical y el origen a la ficha', () => {
    const file: CharactersFile = {
      characters: {
        喝: { strokes: ['M'], medians: [[[1, 1]]], radical: '口', radicalMeaning: 'boca', etymology: { type: 'pictophonetic', semantic: '口', phonetic: '曷', hint: 'boca' } },
      },
    };
    expect(createCharacterLoader(file)('喝')).toMatchObject({
      radical: '口',
      radicalMeaning: 'boca',
      etymology: { type: 'pictophonetic', semantic: '口', phonetic: '曷', hint: 'boca' },
    });
  });
});
