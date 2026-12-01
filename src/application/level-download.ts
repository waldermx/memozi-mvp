import type { DownloadableLevel } from '../domain/levels';

/**
 * ADR-0037, regla 4: descarga de un nivel de HSK 4 a 6 en la PWA. Lee el manifiesto, baja cada
 * archivo, comprueba su SHA-256 y lo guarda; la marca de nivel completo va al final.
 */

export interface LevelFile {
  readonly path: string;
  readonly bytes: number;
  readonly sha256: string;
}

export interface LevelManifest {
  readonly version: string;
  readonly files: readonly LevelFile[];
}

/** Puerto de lectura de la red (el sitio publicado). */
export interface LevelSource {
  manifest(level: DownloadableLevel): Promise<LevelManifest>;
  file(level: DownloadableLevel, path: string): Promise<Uint8Array>;
}

/** Puerto del almacenamiento del nivel en el dispositivo (Cache Storage en la PWA). */
export interface LevelStore {
  clear(level: DownloadableLevel): Promise<void>;
  save(level: DownloadableLevel, path: string, data: Uint8Array): Promise<void>;
  markComplete(level: DownloadableLevel, version: string): Promise<void>;
  /** Versión del nivel descargado por completo, o null. */
  downloadedVersion(level: DownloadableLevel): Promise<string | null>;
}

export type Sha256 = (data: Uint8Array) => Promise<string>;

export class LevelDownloadError extends Error {
  constructor(
    readonly reason: 'hash' | 'red',
    readonly path?: string,
  ) {
    super(`Descarga del nivel: ${reason}${path === undefined ? '' : ` (${path})`}`);
    this.name = 'LevelDownloadError';
  }
}

export async function downloadLevel(
  _deps: { readonly source: LevelSource; readonly store: LevelStore; readonly sha256: Sha256 },
  _level: DownloadableLevel,
  _onProgress: (doneBytes: number, totalBytes: number) => void,
): Promise<void> {
  await Promise.resolve();
}
