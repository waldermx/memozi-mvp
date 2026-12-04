/**
 * ADR-0036: grabaciones de audio-cmn. El manifiesto content/data/audio-cmn.psv fija el SHA-256 de
 * cada archivo usado; la tabla content/data/audio-revision.psv anota las palabras que alguien debe
 * escuchar y su veredicto. Una palabra descartada se trata como faltante (regla 4).
 */

export const AUDIO_CMN_COMMIT = 'f759a0f18f27690742957619e1248ed91e9b3f2c';
export const AUDIO_CMN_BASE = `https://raw.githubusercontent.com/hugolpz/audio-cmn/${AUDIO_CMN_COMMIT}/64k/hsk/`;

/** Nombre del archivo en audio-cmn: solo el hanzi, sin pinyin (de ahí el riesgo de lectura). */
export function audioSourceFile(hanzi: string): string {
  return `cmn-${hanzi}.mp3`;
}

export function audioSourceUrl(hanzi: string): string {
  return `${AUDIO_CMN_BASE}${encodeURIComponent(audioSourceFile(hanzi))}`;
}

/** Ruta en el paquete: por número, para no tener rutas Unicode en Workbox ni en el APK (regla 2). */
export function audioPackagePath(number: number): string {
  return `audio/${String(number)}.mp3`;
}

export interface AudioEntry {
  readonly hanzi: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly duracionMs: number;
  readonly picoDb: number;
}

const filas = (psv: string): { linea: number; campos: string[] }[] =>
  psv
    .split('\n')
    .map((texto, i) => ({ linea: i + 1, texto: texto.trim() }))
    .filter((f) => f.texto !== '' && !f.texto.startsWith('#'))
    .map((f) => ({ linea: f.linea, campos: f.texto.split('|') }));

/** Lee `hanzi|sha256|bytes|duracion_ms|pico_db`. */
export function parseAudioManifest(psv: string): { entries: Map<string, AudioEntry>; errors: string[] } {
  const entries = new Map<string, AudioEntry>();
  const errors: string[] = [];
  for (const { linea, campos } of filas(psv)) {
    const [hanzi, sha256, bytes, duracion, pico] = campos;
    if (campos.length !== 5 || hanzi === undefined || hanzi === '' || sha256 === undefined || !/^[0-9a-f]{64}$/.test(sha256)) {
      errors.push(`audio-cmn.psv:${String(linea)}: línea mal formada`);
      continue;
    }
    if (entries.has(hanzi)) {
      errors.push(`audio-cmn.psv:${String(linea)}: ${hanzi} repetido`);
      continue;
    }
    entries.set(hanzi, { hanzi, sha256, bytes: Number(bytes), duracionMs: Number(duracion), picoDb: Number(pico) });
  }
  return { entries, errors };
}

export type Veredicto = 'pendiente' | 'bien' | 'descartar';

export interface Revision {
  readonly hanzi: string;
  readonly motivo: string;
  readonly veredicto: Veredicto;
  /** Quién la escuchó; vacío si nadie todavía. */
  readonly escucho: string;
}

const VEREDICTOS: readonly string[] = ['pendiente', 'bien', 'descartar'];

/** Lee `hanzi|motivo|veredicto|escuchó`. */
export function parseAudioRevision(psv: string): { revision: Map<string, Revision>; errors: string[] } {
  const revision = new Map<string, Revision>();
  const errors: string[] = [];
  for (const { linea, campos } of filas(psv)) {
    const [hanzi, motivo, veredicto, escucho] = campos;
    if (campos.length !== 4 || hanzi === undefined || hanzi === '' || motivo === undefined || escucho === undefined) {
      errors.push(`audio-revision.psv:${String(linea)}: línea mal formada`);
      continue;
    }
    if (veredicto === undefined || !VEREDICTOS.includes(veredicto)) {
      errors.push(`audio-revision.psv:${String(linea)}: veredicto desconocido (${veredicto ?? ''})`);
      continue;
    }
    if (veredicto !== 'pendiente' && escucho.trim() === '') {
      errors.push(`audio-revision.psv:${String(linea)}: ${hanzi} tiene veredicto sin quién la escuchó`);
      continue;
    }
    revision.set(hanzi, { hanzi, motivo, veredicto: veredicto as Veredicto, escucho });
  }
  return { revision, errors };
}

/**
 * Regla 4, comprobación automática: la duración cabe en la palabra (entre 0,3 s y 0,9 s por
 * carácter más 1 s) y el pico supera −30 dB. Devuelve el motivo si falla, o null.
 */
export function revisarAudio(p: { readonly caracteres: number; readonly duracionMs: number; readonly picoDb: number }): string | null {
  const maximo = 900 * p.caracteres + 1000;
  if (p.duracionMs < 300) {
    return `muy corto (${String(p.duracionMs)} ms)`;
  }
  if (p.duracionMs > maximo) {
    return `muy largo (${String(p.duracionMs)} ms para ${String(p.caracteres)} caracteres)`;
  }
  if (p.picoDb < -30) {
    return `casi silencio (pico ${String(p.picoDb)} dB)`;
  }
  return null;
}

export interface AudioAsignado {
  readonly number: number;
  readonly hanzi: string;
  /** Ruta dentro del paquete del nivel, como la guarda palabras.json. */
  readonly ruta: string;
  readonly sha256: string;
}

/** Las palabras del nivel que llevan grabación: están en el manifiesto y no se descartaron. */
export function asignarAudio(
  words: readonly { readonly number: number; readonly simplified: string }[],
  manifest: ReadonlyMap<string, AudioEntry>,
  revision: ReadonlyMap<string, Revision>,
): AudioAsignado[] {
  return words.flatMap((w) => {
    const entry = manifest.get(w.simplified);
    if (entry === undefined || revision.get(w.simplified)?.veredicto === 'descartar') {
      return [];
    }
    return [{ number: w.number, hanzi: w.simplified, ruta: audioPackagePath(w.number), sha256: entry.sha256 }];
  });
}
