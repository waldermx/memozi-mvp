import { describe, expect, it } from 'vitest';
import { parseCedict } from '../../content/scripts/lib/cedict';
import { parseDictionary, parseGraphics } from '../../content/scripts/lib/makemeahanzi';
import { buildPackage } from '../../content/scripts/lib/build-package';

// HU-15: el paquete se genera desde las fuentes con un proceso reproducible y
// falla si falta un carácter, si el pinyin no coincide con CC-CEDICT o si no hay definición.

const CEDICT = [
  '# comentario',
  '愛 爱 [ai4] /to love/',
  '八 八 [ba1] /eight/',
  '爸爸 爸爸 [ba4 ba5] /(coll.) father; dad/',
  '聽 听 [ting1] /to listen/',
  '听 听 [yin3] /smile (archaic)/',
].join('\n');

const GRAPHICS = [
  { character: '爱', strokes: ['M 1 1 Z'], medians: [[[1, 1], [2, 2]]] },
  { character: '八', strokes: ['M 2 2 Z', 'M 3 3 Z'], medians: [[[2, 2]], [[3, 3]]] },
  { character: '爸', strokes: ['M 4 4 Z'], medians: [[[4, 4]]] },
  { character: '听', strokes: ['M 5 5 Z'], medians: [[[5, 5]]] },
].map((x) => JSON.stringify(x)).join('\n');

const DICTIONARY = [
  { character: '爱', radical: '爫' },
  { character: '八', radical: '八' },
  { character: '爸', radical: '父' },
  { character: '听', radical: '口' },
].map((x) => JSON.stringify(x)).join('\n');

const PSV = [
  '# cabecera',
  '1|爱|ài|amar; querer',
  '2|八|bā|ocho',
  '3|爸爸|bà ba|papá',
  '4|听|tīng|escuchar; oír',
].join('\n');

describe('parseCedict', () => {
  it('indexa cada entrada por forma simplificada, con sus sílabas numeradas', () => {
    const index = parseCedict(CEDICT);
    expect(index.get('爸爸')).toEqual([['ba4', 'ba5']]);
    expect(index.get('听')?.map((e) => e[0])).toEqual(['ting1', 'yin3']);
    expect(index.get('聽')).toBeUndefined();
  });
});

describe('parseGraphics y parseDictionary', () => {
  it('leen trazos y medianas por carácter', () => {
    const g = parseGraphics(GRAPHICS);
    expect(g.get('八')?.strokes).toHaveLength(2);
    expect(g.get('八')?.medians[0]).toEqual([[2, 2]]);
  });

  it('leen el radical por carácter', () => {
    expect(parseDictionary(DICTIONARY).get('爸')?.radical).toBe('父');
  });
});

describe('buildPackage', () => {
  it('genera palabras con lección, pinyin validado y trazos de cada carácter', () => {
    const result = buildPackage({
      psv: PSV,
      cedict: parseCedict(CEDICT),
      graphics: parseGraphics(GRAPHICS),
      dictionary: parseDictionary(DICTIONARY),
      lessonSize: 2,
      version: '1.0.0',
      level: 1,
      definitionSource: 'Traducción propia',
    });
    expect(result.errors).toEqual([]);
    expect(result.words.map((w) => w.id)).toEqual(['爱', '八', '爸爸', '听']);
    expect(result.lessons).toEqual([
      { number: 1, wordIds: ['爱', '八'] },
      { number: 2, wordIds: ['爸爸', '听'] },
    ]);
    expect(result.words[2]?.characters).toEqual(['爸', '爸']);
    expect(result.characters['爸']?.radical).toBe('父');
    expect(result.words[0]?.definitions.es.text).toBe('amar; querer');
  });

  it('informa del pinyin que no coincide con CC-CEDICT, sin generar el paquete', () => {
    const psv = '1|八|bà|ocho';
    const result = buildPackage({
      psv,
      cedict: parseCedict(CEDICT),
      graphics: parseGraphics(GRAPHICS),
      dictionary: parseDictionary(DICTIONARY),
      lessonSize: 10,
      version: '1.0.0',
      level: 1,
      definitionSource: 'Traducción propia',
    });
    expect(result.errors.join('\n')).toMatch(/八.*CC-CEDICT/);
  });

  it('falla si falta un carácter sin datos de trazo', () => {
    const psv = '1|吃|chī|comer';
    const result = buildPackage({
      psv,
      cedict: parseCedict(CEDICT),
      graphics: parseGraphics(GRAPHICS),
      dictionary: parseDictionary(DICTIONARY),
      lessonSize: 10,
      version: '1.0.0',
      level: 1,
      definitionSource: 'Traducción propia',
    });
    expect(result.errors.join('\n')).toMatch(/吃.*trazos/);
  });
});

// RF-15: HSK 2 y 3 con el mismo proceso de datos. Tabla 9, Palabra y Definición: nivel HSK,
// versión del contenido, idioma, texto y fuente.
describe('buildPackage por nivel (RF-15)', () => {
  const base = {
    cedict: parseCedict(CEDICT),
    graphics: parseGraphics(GRAPHICS),
    dictionary: parseDictionary(DICTIONARY),
    lessonSize: 10,
    version: '1.1.0',
  };

  it('marca cada palabra con su nivel y la fuente de su definición', () => {
    const result = buildPackage({ ...base, psv: '1|听|tīng|escuchar', level: 2, definitionSource: 'Borrador' });
    expect(result.errors).toEqual([]);
    expect(result.level).toBe('HSK2');
    expect(result.words[0]).toMatchObject({ hsk: 2, definitions: { es: { text: 'escuchar', source: 'Borrador' } } });
  });

  it('falla si la tabla no tiene exactamente las palabras de la lista de referencia', () => {
    const result = buildPackage({ ...base, psv: '1|听|tīng|escuchar', level: 2, definitionSource: 'B', expectedWordIds: ['听', '八'] });
    expect(result.errors.join('\n')).toMatch(/八.*falta/);
    const extra = buildPackage({ ...base, psv: '1|听|tīng|escuchar\n2|八|bā|ocho', level: 2, definitionSource: 'B', expectedWordIds: ['听'] });
    expect(extra.errors.join('\n')).toMatch(/八.*no está en la lista/);
  });

  it('falla si una palabra se repite en la tabla', () => {
    const result = buildPackage({ ...base, psv: '1|听|tīng|escuchar\n2|听|tīng|oír', level: 2, definitionSource: 'B' });
    expect(result.errors.join('\n')).toMatch(/听.*repetida/);
  });
});

// HSK 2 incluye frases (打篮球) que CC-CEDICT no registra completas. Se aceptan si se pueden
// partir en entradas de CC-CEDICT cuyas lecturas, en orden, dan el pinyin de la tabla.
describe('validación de frases contra CC-CEDICT', () => {
  const cedict = parseCedict(['打 打 [da3] /to hit/', '篮球 篮球 [lan2 qiu2] /basketball/', '篮 篮 [lan2] /basket/'].join('\n'));
  const graphics = parseGraphics(['打', '篮', '球'].map((c) => JSON.stringify({ character: c, strokes: ['M 1 1 Z'], medians: [[[1, 1]]] })).join('\n'));
  const base = { cedict, graphics, dictionary: parseDictionary(''), lessonSize: 10, version: '1', level: 2 as const, definitionSource: 'B' };

  it('acepta una frase formada por entradas con el mismo pinyin', () => {
    expect(buildPackage({ ...base, psv: '1|打篮球|dǎ lán qiú|jugar baloncesto' }).errors).toEqual([]);
  });

  it('rechaza la frase si el pinyin no coincide con ninguna partición', () => {
    expect(buildPackage({ ...base, psv: '1|打篮球|dà lán qiú|jugar baloncesto' }).errors.join('\n')).toMatch(/打篮球.*CC-CEDICT/);
  });
});

