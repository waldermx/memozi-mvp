/** Sustituye los marcadores {nombre} de una cadena de es.ts. */
export function format(template: string, values: Readonly<Record<string, string | number>> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const value = values[key];
    return value === undefined ? `{${key}}` : String(value);
  });
}

/** Cifra con su etiqueta en singular o plural (Penpot: «12 repasos pendientes»). */
export function plural(n: number, forma: { readonly uno: string; readonly varios: string }): string {
  return `${String(n)} ${n === 1 ? forma.uno : forma.varios}`;
}
