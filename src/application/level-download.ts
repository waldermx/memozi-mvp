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

async function orNetworkError<T>(promise: Promise<T>, path?: string): Promise<T> {
  try {
    return await promise;
  } catch {
    throw new LevelDownloadError('red', path);
  }
}

/**
 * Borra lo que hubiera del nivel (otra versión o una descarga cortada), baja los archivos en el
 * orden del manifiesto y marca el nivel completo solo si todos llegaron con su SHA-256.
 */
/** Peticiones simultáneas al descargar un nivel. */
const PARALLEL_DOWNLOADS = 6;

export async function downloadLevel(
  deps: { readonly source: LevelSource; readonly store: LevelStore; readonly sha256: Sha256 },
  level: DownloadableLevel,
  onProgress: (doneBytes: number, totalBytes: number) => void,
): Promise<void> {
  const manifest = await orNetworkError(deps.source.manifest(level));
  const total = manifest.files.reduce((sum, f) => sum + f.bytes, 0);
  await deps.store.clear(level);
  let done = 0;
  onProgress(done, total);
  // ADR-0036: con el audio, un nivel tiene hasta 2 150 archivos; uno por uno, la latencia de cada
  // petición domina en el teléfono. Al primer error, ningún trabajador toma otro archivo.
  let next = 0;
  let failed = false;
  const worker = async (): Promise<void> => {
    while (!failed && next < manifest.files.length) {
      const file = manifest.files[next++];
      if (file === undefined) {
        return;
      }
      try {
        const data = await orNetworkError(deps.source.file(level, file.path), file.path);
        if ((await deps.sha256(data)) !== file.sha256) {
          throw new LevelDownloadError('hash', file.path);
        }
        await deps.store.save(level, file.path, data);
      } catch (error: unknown) {
        failed = true;
        throw error;
      }
      done += file.bytes;
      onProgress(done, total);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL_DOWNLOADS, manifest.files.length) }, worker));
  await deps.store.markComplete(level, manifest.version);
}
