/**
 * ADR-0037: manifiesto de un nivel (cada archivo con su tamaño y su SHA-256) e índice de los niveles
 * descargables. La app usa el manifiesto para bajar el nivel y comprobar cada archivo, y el índice,
 * que sí va en la precaché, para mostrar en Ajustes cuánto pesa cada nivel antes de descargarlo.
 */
import { createHash } from 'node:crypto';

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

export function manifiestoDeArchivos(archivos: readonly { readonly ruta: string; readonly datos: Uint8Array }[]): ArchivoDeNivel[] {
  return archivos
    .map(({ ruta, datos }) => ({ ruta, bytes: datos.byteLength, sha256: createHash('sha256').update(datos).digest('hex') }))
    .sort((a, b) => (a.ruta < b.ruta ? -1 : a.ruta > b.ruta ? 1 : 0));
}

export function indiceDeNiveles(
  version: string,
  niveles: readonly { readonly nivel: number; readonly palabras: number; readonly archivos: readonly ArchivoDeNivel[] }[],
): IndiceDeNiveles {
  return {
    schema: 1,
    version,
    niveles: [...niveles]
      .sort((a, b) => a.nivel - b.nivel)
      .map(({ nivel, palabras, archivos }) => ({ nivel, palabras, archivos: archivos.length, bytes: archivos.reduce((t, a) => t + a.bytes, 0) })),
  };
}
