import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { es } from '../../../src/i18n/es';

// RNF-10: todos los textos están en el archivo de traducción. Esta prueba detecta
// texto en español escrito directamente en la interfaz (acentos, ñ o signos de pregunta).
const SRC_DIR = join(import.meta.dirname, '..', '..', '..', 'src');
const UI_DIR = join(SRC_DIR, 'ui');
const SPANISH_RE = /[áéíóúüñÁÉÍÓÚÑ¿¡]/u;
const STRING_LITERAL_RE = /(['"`])((?:\\.|(?!\1).)*)\1/gu;

function uiFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return uiFiles(path);
    return name.endsWith('.ts') ? [path] : [];
  });
}

type Textos = string | readonly Textos[] | { readonly [clave: string]: Textos };
const cadenas = (v: Textos): string[] => (typeof v === 'string' ? [v] : Object.values(v).flatMap(cadenas));

describe('textos de la interfaz', () => {
  it('el archivo de traducción tiene cadenas no vacías', () => {
    const values = cadenas(es);
    expect(values.length).toBeGreaterThan(20);
    expect(values.every((v) => v.trim() !== '')).toBe(true);
  });

  it('no hay texto en español escrito fuera de src/i18n', () => {
    const offenders = uiFiles(UI_DIR).flatMap((file) => {
      const source = readFileSync(file, 'utf8');
      return [...source.matchAll(STRING_LITERAL_RE)]
        .map((m) => m[2] ?? '')
        .filter((literal) => SPANISH_RE.test(literal))
        .map((literal) => `${file}: «${literal}»`);
    });
    expect(offenders).toEqual([]);
  });
});

// H-23 de la revisión del 2026-12-03: los mensajes técnicos de Error, RangeError, etc. (consola, nunca la pantalla) van
// en inglés; los que ve la persona salen de src/i18n con format(). La prueba de acentos no veía
// «No se pudo traer…», que no lleva ninguno.
const ERROR_LITERAL_RE = /new \w*Error\((['"`])((?:\\.|(?!\1).)*)\1/gu;
const PALABRAS_EN_ESPANOL = /\b(no|se|de|del|la|el|al|un|una|debe|ser|falta|leer|pudo|traer|tarjeta)\b/iu;

describe('mensajes técnicos (H-23)', () => {
  it('los Error escritos a mano en src/ están en inglés', () => {
    const offenders = uiFiles(SRC_DIR)
      .filter((file) => !file.includes(join('src', 'i18n')))
      .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(ERROR_LITERAL_RE)].map((m) => ({ file, literal: m[2] ?? '' })))
      .filter(({ literal }) => PALABRAS_EN_ESPANOL.test(literal) || SPANISH_RE.test(literal))
      .map(({ file, literal }) => `${file}: «${literal}»`);
    expect(offenders).toEqual([]);
  });
});
