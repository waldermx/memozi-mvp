/**
 * ADR-0038: tablas propias de lecciones por tema. content/data/lecciones/hskN.psv da la lección de
 * cada palabra (`hanzi|leccion|origen`) y content/data/lecciones/titulos.psv el título de cada
 * lección (`nivel|leccion|titulo`).
 */

export function parseLecciones(_psv: string): { of: Map<string, number>; errors: string[] } {
  return { of: new Map(), errors: [] };
}

export function parseTitulos(_psv: string): { titulos: Map<number, Map<number, string>>; errors: string[] } {
  return { titulos: new Map(), errors: [] };
}
