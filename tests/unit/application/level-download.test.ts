import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { downloadLevel, LevelDownloadError, type LevelManifest, type LevelSource, type LevelStore } from '../../../src/application/level-download';

// ADR-0037, regla 4: la descarga de un nivel lee su manifiesto, baja cada archivo, comprueba su
// SHA-256 y lo guarda; la marca de nivel completo va al final, así que una descarga cortada o un
// archivo dañado nunca dejan el nivel como descargado.
const bytes = (texto: string): Uint8Array => new TextEncoder().encode(texto);
const sha256 = (datos: Uint8Array): Promise<string> => Promise.resolve(createHash('sha256').update(datos).digest('hex'));
const hex = (texto: string): string => createHash('sha256').update(texto).digest('hex');

const ARCHIVOS: Record<string, string> = { 'palabras.json': '{"w":1}', 'audio/1.mp3': 'mp3' };
const manifiesto: LevelManifest = {
  version: '1.2.0',
  files: Object.entries(ARCHIVOS).map(([path, texto]) => ({ path, bytes: bytes(texto).byteLength, sha256: hex(texto) })),
};

function fuente(contenido: Record<string, string> = ARCHIVOS): LevelSource {
  return {
    manifest: () => Promise.resolve(manifiesto),
    file: (_level, path) => {
      const texto = contenido[path];
      return texto === undefined ? Promise.reject(new Error('sin red')) : Promise.resolve(bytes(texto));
    },
  };
}

function almacen(): LevelStore & { log: string[] } {
  const log: string[] = [];
  return {
    log,
    clear: (level) => { log.push(`borrar ${String(level)}`); return Promise.resolve(); },
    save: (level, path) => { log.push(`guardar ${String(level)} ${path}`); return Promise.resolve(); },
    markComplete: (level, version) => { log.push(`completo ${String(level)} ${version}`); return Promise.resolve(); },
    downloadedVersion: () => Promise.resolve(null),
  };
}

describe('descargar un nivel (ADR-0037)', () => {
  it('borra lo anterior, guarda cada archivo y marca el nivel completo al final', async () => {
    const store = almacen();
    const avance: [number, number][] = [];
    await downloadLevel({ source: fuente(), store, sha256 }, 4, (hechos, total) => { avance.push([hechos, total]); });
    expect(store.log).toEqual(['borrar 4', 'guardar 4 palabras.json', 'guardar 4 audio/1.mp3', 'completo 4 1.2.0']);
    expect(avance.at(-1)).toEqual([10, 10]);
    expect(avance.map(([h]) => h)).toEqual([...avance.map(([h]) => h)].sort((a, b) => a - b));
  });

  it('un archivo con otro SHA-256 detiene la descarga sin marcar el nivel', async () => {
    const store = almacen();
    const error = await downloadLevel({ source: fuente({ ...ARCHIVOS, 'audio/1.mp3': 'otro' }), store, sha256 }, 5, () => undefined).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LevelDownloadError);
    expect((error as LevelDownloadError).reason).toBe('hash');
    expect(store.log.some((l) => l.startsWith('completo'))).toBe(false);
  });

  it('un corte de red detiene la descarga sin marcar el nivel', async () => {
    const store = almacen();
    const error = await downloadLevel({ source: fuente({ 'palabras.json': '{"w":1}' }), store, sha256 }, 6, () => undefined).catch((e: unknown) => e);
    expect((error as LevelDownloadError).reason).toBe('red');
    expect(store.log.some((l) => l.startsWith('completo'))).toBe(false);
  });
});
