/**
 * Genera los paquetes de contenido HSK 1 a 6 (HU-15, RF-15, ADR-0006 y ADR-0037).
 *
 *   npm run content:build
 *
 * 1. Descarga las fuentes que falten en content/sources/ y verifica su SHA-256 (content/sources.json).
 * 2. Lee las tablas curadas content/data/hskN.psv y las fuentes.
 * 3. Valida cada palabra contra la lista de referencia del nivel, CC-CEDICT y Make Me a Hanzi.
 *    Si hay errores en cualquier nivel, no escribe nada y termina con código 1.
 * 4. Escribe public/content/hskN/: palabras, trazos, grabaciones (ADR-0036), manifiesto y
 *    licencias, y el índice public/content/niveles.json de los niveles descargables (ADR-0037).
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCedict } from './lib/cedict';
import { AI_DRAFT_DEFINITION_SOURCE, buildPackage, DEFINITION_SOURCE, DRAFT_DEFINITION_SOURCE, type ContentPackage, type HskLevel } from './lib/build-package';
import { indiceDeNiveles, manifiestoDeArchivos, type ArchivoDeNivel } from './lib/paquete-nivel';
import { parseDictionary, parseGraphics } from './lib/makemeahanzi';
import { enParalelo } from './lib/en-paralelo';
import { parseLecciones, parseTitulos } from './lib/lecciones';
import { parseOrigen, parseRadicales, parseSignificados } from './lib/ficha';
import { asignarAudio, audioSourceFile, audioSourceUrl, parseAudioManifest, parseAudioRevision, type AudioAsignado } from './lib/audio';

/**
 * 1.1.0: se agregan HSK 2 y 3 (RF-15) y la lista de referencia de cada nivel.
 * 1.2.0: HSK 4 a 6 (ADR-0037), caracteres.json compacto y manifiesto con el SHA-256 de cada archivo.
 * 1.2.1: correcciones a mano de la muestra revisada (H-07) y la fuente de las glosas de HSK 2 y 3 dice
 *        que son un borrador con asistencia de IA (ADR-0051).
 */
const CONTENT_VERSION = '1.2.1';
/** ADR-0037: estos niveles no van en la precaché ni en git; la PWA los descarga desde Ajustes. */
const DOWNLOADABLE: readonly HskLevel[] = [4, 5, 6];
const LESSON_SIZE = 10;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT_DIR = join(ROOT, 'content');
const SOURCES_DIR = join(CONTENT_DIR, 'sources');
const outDir = (level: HskLevel): string => join(ROOT, 'public', 'content', `hsk${String(level)}`);

/**
 * Las glosas de HSK 1 las revisó el autor; las de HSK 2 y 3 son un borrador y lo dicen en su
 * fuente (Tabla 9, Definición), para que la interfaz y el paquete no las presenten como revisadas.
 */
const LEVELS: readonly { readonly level: HskLevel; readonly definitionSource: string }[] = [
  { level: 1, definitionSource: DEFINITION_SOURCE },
  { level: 2, definitionSource: DRAFT_DEFINITION_SOURCE },
  { level: 3, definitionSource: DRAFT_DEFINITION_SOURCE },
  { level: 4, definitionSource: AI_DRAFT_DEFINITION_SOURCE },
  { level: 5, definitionSource: AI_DRAFT_DEFINITION_SOURCE },
  { level: 6, definitionSource: AI_DRAFT_DEFINITION_SOURCE },
];

interface SourceEntry {
  readonly file: string;
  readonly url: string;
  /**
   * ADR-0035: copia versionada en el repositorio (ruta desde content/) para las fuentes cuya URL no
   * es estable, como la exportación diaria de CC-CEDICT. Si existe, se usa en lugar de descargar.
   */
  readonly copiaFijada?: string;
  readonly sha256: string;
  readonly name: string;
  readonly license: string;
  readonly licenseUrl: string;
}

async function ensureSource(entry: SourceEntry): Promise<Buffer> {
  mkdirSync(SOURCES_DIR, { recursive: true });
  const path = join(SOURCES_DIR, entry.file);
  if (!existsSync(path) && entry.copiaFijada !== undefined) {
    console.log(`Copiando ${entry.file} desde content/${entry.copiaFijada}…`);
    writeFileSync(path, readFileSync(join(CONTENT_DIR, entry.copiaFijada)));
  }
  if (!existsSync(path)) {
    console.log(`Descargando ${entry.file}…`);
    const response = await fetch(entry.url);
    if (!response.ok) {
      throw new Error(`No se pudo descargar ${entry.url}: HTTP ${String(response.status)}`);
    }
    writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  }
  const data = readFileSync(path);
  const digest = createHash('sha256').update(data).digest('hex');
  if (digest !== entry.sha256) {
    throw new Error(`SHA-256 de ${entry.file} no coincide (esperado ${entry.sha256}, obtenido ${digest})`);
  }
  return data;
}

function readCedictText(zip: string): string {
  // execFile sin shell: el nombre del archivo nunca se interpreta.
  return execFileSync('unzip', ['-p', zip, 'cedict_ts.u8'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

/** ADR-0036: la grabación se descarga si falta y se verifica con el SHA-256 de content/data/audio-cmn.psv. */
async function ensureAudio(a: AudioAsignado): Promise<Buffer> {
  const dir = join(SOURCES_DIR, 'audio-cmn');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, audioSourceFile(a.hanzi));
  if (!existsSync(path)) {
    const response = await fetch(audioSourceUrl(a.hanzi));
    if (!response.ok) {
      throw new Error(`No se pudo descargar la grabación de ${a.hanzi}: HTTP ${String(response.status)}`);
    }
    writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  }
  const data = readFileSync(path);
  const digest = createHash('sha256').update(data).digest('hex');
  if (digest !== a.sha256) {
    throw new Error(`SHA-256 de la grabación de ${a.hanzi} no coincide (esperado ${a.sha256}, obtenido ${digest})`);
  }
  return data;
}


async function main(): Promise<void> {
  const manifest = JSON.parse(readFileSync(join(CONTENT_DIR, 'sources.json'), 'utf8')) as { sources: SourceEntry[] };
  const byFile = new Map(manifest.sources.map((s) => [s.file, s]));
  const need = (file: string): SourceEntry => {
    const found = byFile.get(file);
    if (found === undefined) {
      throw new Error(`Falta ${file} en content/sources.json`);
    }
    return found;
  };

  await ensureSource(need('cedict.zip'));
  const graphics = await ensureSource(need('graphics.txt'));
  const dictionary = await ensureSource(need('dictionary.txt'));
  const copying = await ensureSource(need('COPYING'));

  const chvLicense = await ensureSource(need('complete-hsk-vocabulary-LICENSE'));

  // ADR-0036: content/sources.json fija el SHA-256 del manifiesto de grabaciones, y el manifiesto
  // fija el de cada grabación.
  const audioPsv = readFileSync(join(CONTENT_DIR, 'data', 'audio-cmn.psv'));
  const audioDigest = createHash('sha256').update(audioPsv).digest('hex');
  if (audioDigest !== need('audio-cmn.psv').sha256) {
    throw new Error(`SHA-256 de content/data/audio-cmn.psv no coincide con content/sources.json (obtenido ${audioDigest})`);
  }
  const audioManifest = parseAudioManifest(audioPsv.toString('utf8'));
  const audioRevision = parseAudioRevision(readFileSync(join(CONTENT_DIR, 'data', 'audio-revision.psv'), 'utf8'));
  const audioErrors = [...audioManifest.errors, ...audioRevision.errors];
  if (audioErrors.length > 0) {
    throw new Error(`Errores en las tablas de audio:\n  - ${audioErrors.join('\n  - ')}`);
  }

  const zipPath = join(SOURCES_DIR, 'cedict.zip');
  const cedict = parseCedict(readCedictText(zipPath));
  const parsedGraphics = parseGraphics(graphics.toString('utf8'));
  const parsedDictionary = parseDictionary(dictionary.toString('utf8'));

  // ADR-0039 y ADR-0048: significado de los radicales, significado de cada carácter y su origen.
  const radicales = parseRadicales(readFileSync(join(CONTENT_DIR, 'data', 'radicales.psv'), 'utf8'));
  const origen = parseOrigen(readFileSync(join(CONTENT_DIR, 'data', 'origen.psv'), 'utf8'));
  const significados = parseSignificados(readFileSync(join(CONTENT_DIR, 'data', 'significados.psv'), 'utf8'));
  const fichaErrors = [...radicales.errors, ...origen.errors, ...significados.errors];
  if (fichaErrors.length > 0) {
    throw new Error(`Errores en las tablas de la ficha:\n  - ${fichaErrors.join('\n  - ')}`);
  }

  // ADR-0038: lecciones por tema, con su título.
  const titulos = parseTitulos(readFileSync(join(CONTENT_DIR, 'data', 'lecciones', 'titulos.psv'), 'utf8'));
  const results: ContentPackage[] = [];
  for (const { level, definitionSource } of LEVELS) {
    const lecciones = parseLecciones(readFileSync(join(CONTENT_DIR, 'data', 'lecciones', `hsk${String(level)}.psv`), 'utf8'));
    const list = JSON.parse((await ensureSource(need(`hsk-${String(level)}.json`))).toString('utf8')) as { simplified: string }[];
    const pkg = buildPackage({
      psv: readFileSync(join(CONTENT_DIR, 'data', `hsk${String(level)}.psv`), 'utf8'),
      cedict,
      graphics: parsedGraphics,
      dictionary: parsedDictionary,
      lessonSize: LESSON_SIZE,
      version: CONTENT_VERSION,
      level,
      definitionSource,
      expectedWordIds: list.map((w) => w.simplified),
      lessons: { of: lecciones.of, titles: titulos.titulos.get(level) ?? new Map<number, string>() },
      radicalMeanings: radicales.radicales,
      origins: origen.origen,
      characterMeanings: significados.significados,
    });
    results.push({ ...pkg, errors: [...pkg.errors, ...lecciones.errors] });
  }
  if (titulos.errors.length > 0) {
    throw new Error(`Errores en content/data/lecciones/titulos.psv:\n  - ${titulos.errors.join('\n  - ')}`);
  }

  const errors = results.flatMap((r) => r.errors.map((e) => `${r.level}: ${e}`));
  if (errors.length > 0) {
    console.error(`No se generó ningún paquete. ${String(errors.length)} error(es):`);
    for (const error of errors) {
      console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  const descargables: { nivel: number; palabras: number; archivos: ArchivoDeNivel[] }[] = [];
  for (const result of results) {
    const asignados = asignarAudio(result.words, audioManifest.entries, audioRevision.revision);
    const audio = await enParalelo(asignados, 8, async (a) => ({ ...a, datos: await ensureAudio(a) }));
    const archivos = writePackage(result, audio, { copying, chvLicense }, manifest.sources);
    const nivel = result.words[0]?.hsk ?? 1;
    if (DOWNLOADABLE.includes(nivel)) {
      descargables.push({ nivel, palabras: result.words.length, archivos });
    }
    console.log(
      `${result.level} ${CONTENT_VERSION}: ${String(result.words.length)} palabras, ${String(Object.keys(result.characters).length)} caracteres, ${String(audio.length)} grabaciones.`,
    );
  }
  // H-28: desde el ADR-0041 ningún archivo de src/ lee niveles.json (el índice de descarga del ADR-0037).
  // Se sigue generando, reservado, para no cambiar la precaché ni el paquete en el cierre del sprint 7.
  writeJson(join(ROOT, 'public', 'content', 'niveles.json'), indiceDeNiveles(CONTENT_VERSION, descargables));
}

/** Escribe el paquete de un nivel y devuelve sus archivos con tamaño y SHA-256 (ADR-0037). */
function writePackage(
  pkg: ContentPackage,
  audio: readonly (AudioAsignado & { readonly datos: Buffer })[],
  licenses: { copying: Buffer; chvLicense: Buffer },
  sources: readonly SourceEntry[],
): ArchivoDeNivel[] {
  const OUT_DIR = outDir(pkg.words[0]?.hsk ?? 1);
  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(join(OUT_DIR, 'licencias'), { recursive: true });
  mkdirSync(join(OUT_DIR, 'audio'), { recursive: true });
  // ADR-0036, regla 2: el campo `audio` es opcional; el esquema sigue en 1.
  const rutaDe = new Map(audio.map((a) => [a.number, a.ruta]));
  const conAudio = pkg.words.map((w) => {
    const ruta = rutaDe.get(w.number);
    return ruta === undefined ? w : { ...w, audio: ruta };
  });
  const words = { schema: pkg.schema, version: pkg.version, level: pkg.level, lessons: pkg.lessons, words: conAudio };
  const characters = { schema: pkg.schema, version: pkg.version, characters: pkg.characters };
  // ADR-0037: los trazos van sin sangría; con ella, caracteres.json pesaba el doble.
  const files: [string, Buffer][] = [
    ['palabras.json', Buffer.from(`${JSON.stringify(words, null, 2)}\n`)],
    ['caracteres.json', Buffer.from(`${JSON.stringify(characters)}\n`)],
    ['licencias/make-me-a-hanzi-COPYING.txt', licenses.copying],
    ['licencias/complete-hsk-vocabulary-LICENSE.txt', licenses.chvLicense],
    ['licencias/LEEME.md', Buffer.from(licenseNotes(pkg.level, sources))],
    ['licencias/audio-cmn.md', Buffer.from(AUDIO_LICENSE)],
    // ADR-0036, regla 2: copia byte a byte, sin transcodificar.
    ...audio.map((a): [string, Buffer] => [a.ruta, a.datos]),
  ];
  for (const [ruta, datos] of files) {
    writeFileSync(join(OUT_DIR, ruta), datos);
  }
  const archivos = manifiestoDeArchivos(files.map(([ruta, datos]) => ({ ruta, datos })));
  writeJson(join(OUT_DIR, 'manifiesto.json'), {
    name: `memozi-${pkg.level.toLowerCase()}`,
    schema: pkg.schema,
    version: pkg.version,
    level: pkg.level,
    archivos,
    sources: sources.map((s) => ({ name: s.name, license: s.license, sha256: s.sha256 })),
  });
  return archivos;
}

/** ADR-0036, regla 9 (RNF-09). */
const AUDIO_LICENSE = [
  '# Grabaciones de audio',
  '',
  'Grabaciones: Yue Tan, Universidad de Caen (2009), colección Shtooka (SWAC), CC BY-SA 3.0 Estados Unidos (https://creativecommons.org/licenses/by-sa/3.0/us/).',
  '',
  'Selección y compresión: Hugo Lopez y colaboradores (audio-cmn, https://github.com/hugolpz/audio-cmn, commit f759a0f, carpeta 64k/hsk/). Sin modificaciones: cada archivo se copia byte a byte y se renombra con el número de la palabra.',
  '',
  'El audio conserva su licencia; el código de MemoZi es AGPL-3.0-only. Las dos obras se agregan sin mezclarse.',
  '',
].join('\n');

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function licenseNotes(level: string, sources: readonly SourceEntry[]): string {
  const lines = sources.map((s) => `- **${s.name}**: ${s.license}. ${s.licenseUrl}`);
  return [
    `# Licencias de los datos del paquete ${level}`,
    '',
    'El código de MemoZi es AGPL-3.0-only (GNU Affero General Public License, solo la versión 3). Los datos tienen licencias propias que se conservan aparte (ADR-0006):',
    '',
    ...lines,
    '',
    'Las definiciones en español son una traducción propia a partir de CC-CEDICT y se publican bajo CC BY-SA 4.0. Las de HSK 2 y 3 son un borrador hecho con asistencia de IA (ADR-0019); las de HSK 4 a 6, un borrador escrito con IA (ADR-0037). Ninguna de las dos tiene todavía revisión humana (ADR-0051).',
    '',
    'Las lecciones por tema (reparto y títulos) son propias y se publican bajo CC BY-SA 4.0. Se guiaron por el HSK Standard Course (Jiang Liping, Beijing Language and Culture University Press) y por el mazo de Anki mandarin-hsk-standardcourse-anki de RoelTim, solo como referencia (ADR-0038). Las grabaciones tienen su propia licencia: ver audio-cmn.md (ADR-0036).',
    '',
    'En caracteres.json, el significado de cada radical (radicalMeaning) es un borrador propio escrito con IA a partir de CC-CEDICT, bajo CC BY-SA 4.0. El significado de cada carácter (meaning) sigue la misma fuente y licencia. El origen de cada carácter (etymology) es la pista de Make Me a Hanzi (dictionary.txt) traducida al español con IA; como su fuente, se publica bajo LGPL-3.0 o posterior (ver COPYING). Los tres están pendientes de revisión humana (ADR-0039, ADR-0048 y ADR-0051).',
    '',
  ].join('\n');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
