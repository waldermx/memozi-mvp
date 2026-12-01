import type { LevelManifest, LevelSource, LevelStore, Sha256 } from '../../application/level-download';
import type { DownloadableLevel } from '../../domain/levels';

/**
 * ADR-0037, regla 4: en la PWA, cada nivel de HSK 4 a 6 vive en su propia caché (`memozi-hsk4`…).
 * El service worker sirve `content/hskN/` desde esa misma caché (vite.config.ts), así que el
 * reproductor de audio y la app leen las mismas URL con y sin conexión.
 */

export const levelCacheName = (level: DownloadableLevel): string => `memozi-hsk${String(level)}`;
const levelUrl = (base: string, level: DownloadableLevel, path: string): string => `${base}content/hsk${String(level)}/${path}`;
/** Marca de descarga completa; no es un archivo del paquete, así que nunca se pide a la red. */
const MARCA = '.completo';

const TIPOS: Readonly<Record<string, string>> = { json: 'application/json', mp3: 'audio/mpeg', md: 'text/markdown; charset=utf-8', txt: 'text/plain; charset=utf-8' };

function contentType(path: string): string {
  return TIPOS[path.split('.').pop() ?? ''] ?? 'application/octet-stream';
}

/** Copia a un ArrayBuffer propio: `Response` no acepta vistas sobre un SharedArrayBuffer. */
function bufferOf(data: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  return copy.buffer;
}

export function createCacheLevelStore(storage: CacheStorage, base: string): LevelStore {
  return {
    async clear(level) {
      await storage.delete(levelCacheName(level));
    },
    async save(level, path, data) {
      const cache = await storage.open(levelCacheName(level));
      await cache.put(
        levelUrl(base, level, path),
        new Response(bufferOf(data), { headers: { 'Content-Type': contentType(path), 'Content-Length': String(data.byteLength) } }),
      );
    },
    async markComplete(level, version) {
      const cache = await storage.open(levelCacheName(level));
      await cache.put(levelUrl(base, level, MARCA), new Response(JSON.stringify({ version }), { headers: { 'Content-Type': 'application/json' } }));
    },
    async downloadedVersion(level) {
      if (!(await storage.has(levelCacheName(level)))) {
        return null;
      }
      const cache = await storage.open(levelCacheName(level));
      const marca = await cache.match(levelUrl(base, level, MARCA));
      if (marca === undefined) {
        return null;
      }
      const { version } = (await marca.json()) as { version?: unknown };
      return typeof version === 'string' ? version : null;
    },
  };
}

interface ManifiestoPublicado {
  readonly version: string;
  readonly archivos: readonly { readonly ruta: string; readonly bytes: number; readonly sha256: string }[];
}

/**
 * Lee el nivel del sitio. `no-cache` revalida con el servidor: tras una actualización, la caché
 * HTTP del navegador no debe devolver un archivo de la versión anterior.
 */
export function createFetchLevelSource(fetchFn: typeof fetch, base: string): LevelSource {
  const get = async (url: string): Promise<Response> => {
    const response = await fetchFn(url, { cache: 'no-cache' });
    if (!response.ok) {
      throw new Error(`HTTP ${String(response.status)} al leer ${url}`);
    }
    return response;
  };
  return {
    async manifest(level): Promise<LevelManifest> {
      const m = (await (await get(levelUrl(base, level, 'manifiesto.json'))).json()) as ManifiestoPublicado;
      return { version: m.version, files: m.archivos.map((a) => ({ path: a.ruta, bytes: a.bytes, sha256: a.sha256 })) };
    },
    async file(level, path) {
      return new Uint8Array(await (await get(levelUrl(base, level, path))).arrayBuffer());
    },
  };
}

export function webCryptoSha256(subtle: SubtleCrypto): Sha256 {
  return async (data) => {
    const digest = new Uint8Array(await subtle.digest('SHA-256', bufferOf(data)));
    return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
  };
}

/** Lee un archivo de un nivel descargado: primero de su caché, así funciona sin service worker. */
export async function readLevelJson<T>(storage: CacheStorage | null, fetchFn: typeof fetch, base: string, level: DownloadableLevel, path: string): Promise<T> {
  const url = levelUrl(base, level, path);
  const cached = storage === null ? undefined : await (await storage.open(levelCacheName(level))).match(url);
  const response = cached ?? (await fetchFn(url));
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} al leer ${url}`);
  }
  return (await response.json()) as T;
}
