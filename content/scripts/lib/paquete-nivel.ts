/**
 * ADR-0037: manifiesto de un nivel (cada archivo con su tamaño y su SHA-256) e índice de los niveles
 * descargables. La app usa el manifiesto para bajar el nivel y comprobar cada archivo, y el índice,
 * que sí va en la precaché, para mostrar en Ajustes cuánto pesa cada nivel antes de descargarlo.
 */

export interface ArchivoDeNivel {
  readonly ruta: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface IndiceDeNiveles {
  readonly schema: 1;
  readonly version: string;
  readonly niveles: readonly { readonly nivel: number; readonly palabras: number; readonly archivos: number; readonly bytes: number }[];
}

export function manifiestoDeArchivos(_archivos: readonly { readonly ruta: string; readonly datos: Uint8Array }[]): ArchivoDeNivel[] {
  return [];
}

export function indiceDeNiveles(
  version: string,
  _niveles: readonly { readonly nivel: number; readonly palabras: number; readonly archivos: readonly ArchivoDeNivel[] }[],
): IndiceDeNiveles {
  return { schema: 1, version, niveles: [] };
}
