/**
 * Niveles HSK del contenido (RF-15 y ADR-0037). HSK 1 a 3 van en la precaché de la PWA; HSK 4 a 6
 * se descargan por nivel desde Ajustes, y en el APK vienen incluidos.
 */

export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type DownloadableLevel = 4 | 5 | 6;

export const BASE_LEVELS: readonly HskLevel[] = [1, 2, 3];
export const DOWNLOADABLE_LEVELS: readonly DownloadableLevel[] = [4, 5, 6];
export const ALL_LEVELS: readonly HskLevel[] = [...BASE_LEVELS, ...DOWNLOADABLE_LEVELS];

export type LevelState = 'incluido' | 'no-descargado' | 'descargado' | 'desactualizado';

/**
 * ADR-0037, regla 4: solo la marca de descarga completa cuenta; archivos sueltos de una descarga
 * cortada no hacen que el nivel esté descargado. En el APK el nivel viene incluido (regla 5).
 */
export function levelState(p: { readonly bundled: boolean; readonly indexVersion: string; readonly downloadedVersion: string | null }): LevelState {
  if (p.bundled) {
    return 'incluido';
  }
  if (p.downloadedVersion === null) {
    return 'no-descargado';
  }
  return p.downloadedVersion === p.indexVersion ? 'descargado' : 'desactualizado';
}

/** ADR-0037, regla 4: un nivel desactualizado se sigue usando hasta que se actualice. */
export function usableLevel(state: LevelState): boolean {
  return state !== 'no-descargado';
}

/**
 * ADR-0037, regla 7, con el orden del ADR-0028 (primero los niveles superiores, luego los
 * inferiores): el nivel de las palabras nuevas cuando el elegido ya no está disponible.
 */
export function fallbackLevel(chosen: HskLevel, available: readonly HskLevel[]): HskLevel {
  if (available.includes(chosen)) {
    return chosen;
  }
  const rank = (l: number): number => (l >= chosen ? l - chosen : 10 + l);
  return [...available].sort((a, b) => rank(a) - rank(b))[0] ?? 1;
}
