import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { parseCedict } from '../../content/scripts/lib/cedict';
import { parseDictionary, parseGraphics } from '../../content/scripts/lib/makemeahanzi';
import { buildPackage } from '../../content/scripts/lib/build-package';
import { indiceDeNiveles, manifiestoDeArchivos } from '../../content/scripts/lib/paquete-nivel';

// ADR-0037: HSK 4 a 6 con el mismo proceso de datos que HSK 1 a 3, y un manifiesto con el tamaño
// y el SHA-256 de cada archivo, que la app usa para descargar el nivel y comprobarlo.

const cedict = parseCedict(['愛情 爱情 [ai4 qing2] /romance; love (romantic)/'].join('\n'));
const graphics = parseGraphics(['爱', '情'].map((c) => JSON.stringify({ character: c, strokes: ['M 1 1 Z'], medians: [[[1, 1]]] })).join('\n'));

describe('buildPackage con HSK 4 a 6 (ADR-0037)', () => {
  it.each([4, 5, 6] as const)('genera el paquete de HSK %i con su nivel en cada palabra', (level) => {
    const result = buildPackage({
      psv: '1|爱情|ài qíng|amor (romántico)',
      cedict,
      graphics,
      dictionary: parseDictionary(''),
      lessonSize: 10,
      version: '1.2.0',
      level,
      definitionSource: 'Borrador',
    });
    expect(result.errors).toEqual([]);
    expect(result.level).toBe(`HSK${String(level)}`);
    expect(result.words[0]?.hsk).toBe(level);
  });
});

describe('manifiestoDeArchivos (ADR-0037)', () => {
  const sha = (texto: string): string => createHash('sha256').update(texto).digest('hex');

  it('lista cada archivo con su tamaño en bytes y su SHA-256, ordenados por ruta', () => {
    const archivos = manifiestoDeArchivos([
      { ruta: 'palabras.json', datos: new TextEncoder().encode('{"a":1}') },
      { ruta: 'audio/2.mp3', datos: new TextEncoder().encode('ab') },
      { ruta: 'caracteres.json', datos: new TextEncoder().encode('{}') },
    ]);
    expect(archivos).toEqual([
      { ruta: 'audio/2.mp3', bytes: 2, sha256: sha('ab') },
      { ruta: 'caracteres.json', bytes: 2, sha256: sha('{}') },
      { ruta: 'palabras.json', bytes: 7, sha256: sha('{"a":1}') },
    ]);
  });
});

describe('indiceDeNiveles (ADR-0037)', () => {
  it('resume cada nivel descargable: palabras, archivos, bytes y versión', () => {
    const indice = indiceDeNiveles('1.2.0', [
      { nivel: 5, palabras: 1300, archivos: [{ ruta: 'a', bytes: 10, sha256: 'x' }, { ruta: 'b', bytes: 5, sha256: 'y' }] },
      { nivel: 4, palabras: 598, archivos: [{ ruta: 'a', bytes: 7, sha256: 'z' }] },
    ]);
    expect(indice).toEqual({
      schema: 1,
      version: '1.2.0',
      niveles: [
        { nivel: 4, palabras: 598, archivos: 1, bytes: 7 },
        { nivel: 5, palabras: 1300, archivos: 2, bytes: 15 },
      ],
    });
  });
});
