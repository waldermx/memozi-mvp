/** Generador del CSS de los temas a partir de la exportación de Penpot (esqueleto). */
export interface PenpotToken {
  readonly name: string;
  readonly type: string;
  readonly value: unknown;
}
export interface PenpotExport {
  readonly temas: readonly { readonly name: string; readonly sets: readonly string[] }[];
  readonly conjuntos: readonly { readonly name: string; readonly tokens: readonly PenpotToken[] }[];
  readonly tipografias: readonly Record<string, string>[];
}
export const THEMES: readonly { readonly id: string; readonly name: string }[] = [];
export function buildTokensCss(_source: PenpotExport): string {
  return '';
}
export function themeColors(_source: PenpotExport, _theme: string): Record<string, string> {
  return {};
}
export function contrastRatio(_a: string, _b: string): number {
  return 0;
}
