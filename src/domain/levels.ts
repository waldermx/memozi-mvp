/**
 * Niveles HSK del contenido (RF-15 y ADR-0037). HSK 1 a 3 van en la precaché de la PWA; HSK 4 a 6
 * se descargan por nivel desde Ajustes, y en el APK vienen incluidos.
 */

export type HskLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type DownloadableLevel = 4 | 5 | 6;

export const BASE_LEVELS: readonly HskLevel[] = [];
export const DOWNLOADABLE_LEVELS: readonly DownloadableLevel[] = [];

export type LevelState = 'incluido' | 'no-descargado' | 'descargado' | 'desactualizado';

export function levelState(_p: { readonly bundled: boolean; readonly indexVersion: string; readonly downloadedVersion: string | null }): LevelState {
  return 'no-descargado';
}

export function usableLevel(_state: LevelState): boolean {
  return false;
}
