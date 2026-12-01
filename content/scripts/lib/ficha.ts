/**
 * ADR-0039: tablas propias para la ficha. content/data/radicales.psv da el significado en español
 * de cada radical (`radical|significado`, CC BY-SA 4.0) y content/data/origen.psv la pista de
 * etimología de Make Me a Hanzi traducida (`caracter|pista`, LGPL-3.0 o posterior).
 */

export function parseRadicales(_psv: string): { radicales: Map<string, string>; errors: string[] } {
  return { radicales: new Map(), errors: [] };
}

export function parseOrigen(_psv: string): { origen: Map<string, string>; errors: string[] } {
  return { origen: new Map(), errors: [] };
}
