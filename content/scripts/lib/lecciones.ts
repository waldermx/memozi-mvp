/**
 * ADR-0038: tablas propias de lecciones por tema. content/data/lecciones/hskN.psv da la lección de
 * cada palabra (`hanzi|leccion|origen`) y content/data/lecciones/titulos.psv el título de cada
 * lección (`nivel|leccion|titulo`).
 */

const ORIGENES: readonly string[] = ['libro', 'tema'];

const filas = (psv: string): { linea: number; campos: string[] }[] =>
  psv
    .split('\n')
    .map((texto, i) => ({ linea: i + 1, texto: texto.trim() }))
    .filter((f) => f.texto !== '' && !f.texto.startsWith('#'))
    .map((f) => ({ linea: f.linea, campos: f.texto.split('|') }));

const entero = (texto: string | undefined): number | null => (texto !== undefined && /^[1-9]\d*$/.test(texto) ? Number(texto) : null);

export function parseLecciones(psv: string): { of: Map<string, number>; errors: string[] } {
  const of = new Map<string, number>();
  const errors: string[] = [];
  for (const { linea, campos } of filas(psv)) {
    const [hanzi, leccion, origen] = campos;
    const numero = entero(leccion);
    if (campos.length !== 3 || hanzi === undefined || hanzi === '') {
      errors.push(`lecciones:${String(linea)}: línea mal formada`);
    } else if (numero === null) {
      errors.push(`lecciones:${String(linea)}: lección no válida (${leccion ?? ''})`);
    } else if (origen === undefined || !ORIGENES.includes(origen)) {
      errors.push(`lecciones:${String(linea)}: origen desconocido (${origen ?? ''})`);
    } else if (of.has(hanzi)) {
      errors.push(`lecciones:${String(linea)}: ${hanzi} repetido`);
    } else {
      of.set(hanzi, numero);
    }
  }
  return { of, errors };
}

export function parseTitulos(psv: string): { titulos: Map<number, Map<number, string>>; errors: string[] } {
  const titulos = new Map<number, Map<number, string>>();
  const errors: string[] = [];
  for (const { linea, campos } of filas(psv)) {
    const [nivel, leccion, titulo] = campos;
    const n = entero(nivel);
    const l = entero(leccion);
    if (campos.length !== 3 || n === null || l === null || titulo === undefined || titulo.trim() === '') {
      errors.push(`titulos:${String(linea)}: línea mal formada`);
      continue;
    }
    const delNivel = titulos.get(n) ?? new Map<number, string>();
    if (delNivel.has(l)) {
      errors.push(`titulos:${String(linea)}: HSK ${String(n)} lección ${String(l)} repetida`);
      continue;
    }
    delNivel.set(l, titulo.trim());
    titulos.set(n, delNivel);
  }
  return { titulos, errors };
}
