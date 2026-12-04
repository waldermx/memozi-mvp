/**
 * ADR-0039: tablas propias para la ficha. content/data/radicales.psv da el significado en español
 * de cada radical (`radical|significado`, CC BY-SA 4.0) y content/data/origen.psv la pista de
 * etimología de Make Me a Hanzi traducida (`caracter|pista`, LGPL-3.0 o posterior).
 */

const HAN = /\p{Script=Han}/u;

/** Filas con su número de línea real (cuentan los comentarios), para que el error apunte bien. */
function filas(psv: string): { linea: number; campos: string[] }[] {
  return psv
    .split('\n')
    .map((texto, i) => ({ linea: i + 1, texto: texto.trim() }))
    .filter((f) => f.texto !== '' && !f.texto.startsWith('#'))
    .map((f) => ({ linea: f.linea, campos: f.texto.split('|').map((c) => c.trim()) }));
}

function leerPares(psv: string, tabla: string, validar: (clave: string, valor: string) => string | null): { mapa: Map<string, string>; errors: string[] } {
  const mapa = new Map<string, string>();
  const errors: string[] = [];
  for (const { linea, campos } of filas(psv)) {
    const [clave, valor] = campos;
    const donde = `${tabla}:${String(linea)}`;
    if (campos.length !== 2 || clave === undefined || clave === '' || valor === undefined || valor === '') {
      errors.push(`${donde}: línea mal formada`);
      continue;
    }
    if (mapa.has(clave)) {
      errors.push(`${donde}: ${clave} repetido`);
      continue;
    }
    const problema = validar(clave, valor);
    if (problema !== null) {
      errors.push(`${donde}: ${clave} ${problema}`);
      continue;
    }
    mapa.set(clave, valor);
  }
  return { mapa, errors };
}

/** El significado del radical va sin chino: es la glosa breve que acompaña al radical en la ficha. */
export function parseRadicales(psv: string): { radicales: Map<string, string>; errors: string[] } {
  const { mapa, errors } = leerPares(psv, 'radicales', (_radical, significado) => (HAN.test(significado) ? 'tiene chino en el significado' : null));
  return { radicales: mapa, errors };
}

/** La pista sí puede nombrar los componentes en chino («Una mujer 女 con un hijo 子»). */
export function parseOrigen(psv: string): { origen: Map<string, string>; errors: string[] } {
  const { mapa, errors } = leerPares(psv, 'origen', () => null);
  return { origen: mapa, errors };
}

/** ADR-0048: la glosa del carácter va sin chino ni pinyin, como la del radical. */
/** Solo las vocales con macrón o carón y las sílabas con número: á, é, í, ó y ú son del español («té», «papá»). */
const PINYIN = /[āǎēěīǐōǒūǔǖǘǚǜ]|[a-zü]+[1-5]/i;

export function parseSignificados(psv: string): { significados: Map<string, string>; errors: string[] } {
  const { mapa, errors } = leerPares(psv, 'significados', (_caracter, significado) =>
    HAN.test(significado) ? 'tiene chino en el significado' : PINYIN.test(significado) ? 'tiene pinyin en el significado' : null,
  );
  return { significados: mapa, errors };
}
