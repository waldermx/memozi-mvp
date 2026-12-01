import { describe, expect, it } from 'vitest';
import { parseCedict } from '../../content/scripts/lib/cedict';
import { parseDictionary, parseGraphics } from '../../content/scripts/lib/makemeahanzi';
import { buildPackage } from '../../content/scripts/lib/build-package';
import { parseLecciones, parseTitulos } from '../../content/scripts/lib/lecciones';

// ADR-0038: las lecciones siguen los temas del HSK Standard Course. La lección de cada palabra y el
// título de cada lección son tablas propias; el generador falla si no cuadran con el nivel.

describe('tablas de lecciones (ADR-0038)', () => {
  it('lee la lección de cada palabra y su origen', () => {
    const { of, errors } = parseLecciones('# cabecera\n你|1|libro\n说话|6|tema\n');
    expect(errors).toEqual([]);
    expect(of).toEqual(new Map([['你', 1], ['说话', 6]]));
  });

  it('rechaza un origen desconocido, una lección que no es un número y una palabra repetida', () => {
    expect(parseLecciones('你|1|otro').errors[0]).toMatch(/origen/);
    expect(parseLecciones('你|x|libro').errors[0]).toMatch(/lección/);
    expect(parseLecciones('你|1|libro\n你|2|tema').errors).toEqual(['lecciones:2: 你 repetido']);
  });

  it('lee los títulos por nivel y lección', () => {
    const { titulos, errors } = parseTitulos('1|1|Saludos y disculpas\n1|2|Dar las gracias\n4|1|Amor y personalidad');
    expect(errors).toEqual([]);
    expect(titulos.get(1)?.get(2)).toBe('Dar las gracias');
    expect(titulos.get(4)?.get(1)).toBe('Amor y personalidad');
  });
});

describe('buildPackage con lecciones por tema (ADR-0038)', () => {
  const cedict = parseCedict(['你 你 [ni3] /you/', '好 好 [hao3] /good/', '八 八 [ba1] /eight/'].join('\n'));
  const graphics = parseGraphics(['你', '好', '八'].map((c) => JSON.stringify({ character: c, strokes: ['M 1 1 Z'], medians: [[[1, 1]]] })).join('\n'));
  const psv = '1|八|bā|ocho\n2|好|hǎo|bueno\n3|你|nǐ|tú';
  const base = { psv, cedict, graphics, dictionary: parseDictionary(''), lessonSize: 10, version: '1.2.0', level: 1 as const, definitionSource: 'x' };
  const titles = new Map([[1, 'Saludos'], [2, 'Números']]);

  it('cada palabra toma su lección de la tabla, y cada lección lleva su título', () => {
    const result = buildPackage({ ...base, lessons: { of: new Map([['你', 1], ['好', 1], ['八', 2]]), titles } });
    expect(result.errors).toEqual([]);
    expect(result.words.map((w) => [w.id, w.lesson])).toEqual([['八', 2], ['好', 1], ['你', 1]]);
    expect(result.lessons).toEqual([
      { number: 1, title: 'Saludos', wordIds: ['好', '你'] },
      { number: 2, title: 'Números', wordIds: ['八'] },
    ]);
  });

  it('falla si una palabra no tiene lección, si una lección no tiene título o se queda vacía, o si sobra una palabra', () => {
    const r = buildPackage({
      ...base,
      lessons: { of: new Map([['你', 1], ['好', 3], ['北京', 1]]), titles: new Map([[1, 'Saludos'], [2, 'Números'], [3, '']]) },
    });
    expect(r.errors).toEqual(
      expect.arrayContaining([
        '八: sin lección (ADR-0038)',
        'lección 3: sin título (ADR-0038)',
        'lección 2: sin palabras (ADR-0038)',
        '北京: está en la tabla de lecciones pero no en el nivel (ADR-0038)',
      ]),
    );
  });
});
