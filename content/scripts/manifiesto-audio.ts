/**
 * ADR-0036: arma content/data/audio-cmn.psv (el SHA-256 de cada grabación usada) y agrega a
 * content/data/audio-revision.psv las palabras de riesgo y las que fallan la comprobación
 * automática. Se corre una sola vez, o cuando cambian las listas; content:build solo verifica.
 *
 *   npx tsx content/scripts/manifiesto-audio.ts
 *
 * Necesita ffprobe y ffmpeg. Las grabaciones quedan en content/sources/audio-cmn/ (sin versionar).
 */
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { enParalelo } from './lib/en-paralelo';
import { AUDIO_CMN_COMMIT, audioSourceFile, audioSourceUrl, parseAudioRevision, revisarAudio, type AudioEntry, type Revision } from './lib/audio';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DATA = join(ROOT, 'content', 'data');
export const AUDIO_DIR = join(ROOT, 'content', 'sources', 'audio-cmn');

/** ADR-0036, contexto: palabras de HSK 1 a 3 cuya grabación puede tener otra lectura. */
const RIESGO: readonly { readonly palabras: string; readonly motivo: string }[] = [
  { palabras: '的 了 得 地 着 吧 吗 呢 啊', motivo: 'partícula leída aislada' },
  { palabras: '长 还 为 好 少 只 种 教 差 难 和 都 分 更 要', motivo: 'dos lecturas comunes' },
  { palabras: '东西 多少 告诉 妻子 地方 故事 过去 女人 便宜', motivo: 'tono neutro' },
];

async function descargar(hanzi: string): Promise<Buffer | null> {
  const path = join(AUDIO_DIR, audioSourceFile(hanzi));
  if (existsSync(path)) {
    return readFileSync(path);
  }
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const response = await fetch(audioSourceUrl(hanzi));
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${String(response.status)}`);
      }
      const data = Buffer.from(await response.arrayBuffer());
      writeFileSync(path, data);
      return data;
    } catch (error: unknown) {
      if (intento === 3) {
        throw error;
      }
    }
  }
  return null;
}

async function medir(path: string): Promise<{ duracionMs: number; picoDb: number }> {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]);
  const { stderr } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', path, '-af', 'volumedetect', '-f', 'null', '-']);
  const pico = /max_volume: (-?[\d.]+) dB/.exec(stderr);
  return { duracionMs: Math.round(Number(stdout.trim()) * 1000), picoDb: pico === null ? -91 : Number(pico[1]) };
}


async function main(): Promise<void> {
  mkdirSync(AUDIO_DIR, { recursive: true });
  const palabras = [1, 2, 3, 4, 5, 6].flatMap((n) =>
    readFileSync(join(DATA, `hsk${String(n)}.psv`), 'utf8')
      .split('\n')
      .filter((l) => l.trim() !== '' && !l.startsWith('#'))
      .map((l) => l.split('|')[1] ?? ''),
  );
  let hechas = 0;
  const medidas = await enParalelo(palabras, 8, async (hanzi) => {
    const data = await descargar(hanzi);
    if (++hechas % 250 === 0) {
      console.log(`${String(hechas)} de ${String(palabras.length)}…`);
    }
    if (data === null) {
      return null;
    }
    const m = await medir(join(AUDIO_DIR, audioSourceFile(hanzi)));
    const entry: AudioEntry = { hanzi, sha256: createHash('sha256').update(data).digest('hex'), bytes: data.byteLength, ...m };
    return entry;
  });
  const entries = medidas.filter((m): m is AudioEntry => m !== null);
  const fecha = new Date().toISOString().slice(0, 10);
  writeFileSync(
    join(DATA, 'audio-cmn.psv'),
    [
      `# Grabaciones de audio-cmn (commit ${AUDIO_CMN_COMMIT}, carpeta 64k/hsk/), ADR-0036.`,
      `# Generado por content/scripts/manifiesto-audio.ts el ${fecha}. Columnas: hanzi|sha256|bytes|duracion_ms|pico_db`,
      ...entries.map((e) => [e.hanzi, e.sha256, e.bytes, e.duracionMs, e.picoDb].join('|')),
      '',
    ].join('\n'),
  );

  // La revisión conserva los veredictos que ya haya; solo agrega filas nuevas como «pendiente».
  const rutaRevision = join(DATA, 'audio-revision.psv');
  const previa = existsSync(rutaRevision) ? parseAudioRevision(readFileSync(rutaRevision, 'utf8')).revision : new Map<string, Revision>();
  const conAudio = new Set(entries.map((e) => e.hanzi));
  const nuevas = new Map<string, Revision>(previa);
  for (const { palabras: lista, motivo } of RIESGO) {
    for (const hanzi of lista.split(' ').filter((h) => conAudio.has(h) && !nuevas.has(h))) {
      nuevas.set(hanzi, { hanzi, motivo: `riesgo de lectura: ${motivo}`, veredicto: 'pendiente', escucho: '' });
    }
  }
  for (const e of entries) {
    const motivo = revisarAudio({ caracteres: Array.from(e.hanzi).length, duracionMs: e.duracionMs, picoDb: e.picoDb });
    if (motivo !== null && !nuevas.has(e.hanzi)) {
      nuevas.set(e.hanzi, { hanzi: e.hanzi, motivo: `comprobación automática: ${motivo}`, veredicto: 'pendiente', escucho: '' });
    }
  }
  writeFileSync(
    rutaRevision,
    [
      '# Revisión de las grabaciones de audio-cmn (ADR-0036, regla 4). Columnas: hanzi|motivo|veredicto|escuchó',
      '# veredicto: pendiente (conserva el audio), bien o descartar (la palabra queda sin grabación).',
      ...[...nuevas.values()].map((r) => [r.hanzi, r.motivo, r.veredicto, r.escucho].join('|')),
      '',
    ].join('\n'),
  );
  console.log(`${String(entries.length)} de ${String(palabras.length)} palabras con grabación; ${String(nuevas.size)} en revisión.`);
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
