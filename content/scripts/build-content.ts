/**
 * Genera el paquete de contenido HSK 1 (HU-15, ADR-0006).
 *
 *   npm run content:build
 *
 * 1. Descarga las fuentes que falten en content/sources/ y verifica su SHA-256 (content/sources.json).
 * 2. Lee la tabla curada content/data/hsk1.psv y las fuentes.
 * 3. Valida cada palabra y cada carácter. Si hay errores, no escribe nada y termina con código 1.
 * 4. Escribe public/content/hsk1/: palabras, trazos, manifiesto y licencias.
 */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCedict } from './lib/cedict';
import { buildPackage, DEFINITION_SOURCE, type ContentPackage } from './lib/build-package';
import { parseDictionary, parseGraphics } from './lib/makemeahanzi';

const CONTENT_VERSION = '1.0.0';
const LESSON_SIZE = 10;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT_DIR = join(ROOT, 'content');
const SOURCES_DIR = join(CONTENT_DIR, 'sources');
const OUT_DIR = join(ROOT, 'public', 'content', 'hsk1');

interface SourceEntry {
  readonly file: string;
  readonly url: string;
  readonly sha256: string;
  readonly name: string;
  readonly license: string;
  readonly licenseUrl: string;
}

async function ensureSource(entry: SourceEntry): Promise<Buffer> {
  mkdirSync(SOURCES_DIR, { recursive: true });
  const path = join(SOURCES_DIR, entry.file);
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

  const zipPath = join(SOURCES_DIR, 'cedict.zip');
  const result = buildPackage({
    psv: readFileSync(join(CONTENT_DIR, 'data', 'hsk1.psv'), 'utf8'),
    cedict: parseCedict(readCedictText(zipPath)),
    graphics: parseGraphics(graphics.toString('utf8')),
    dictionary: parseDictionary(dictionary.toString('utf8')),
    lessonSize: LESSON_SIZE,
    version: CONTENT_VERSION,
    level: 1,
    definitionSource: DEFINITION_SOURCE,
  });

  if (result.errors.length > 0) {
    console.error(`El paquete no se generó. ${String(result.errors.length)} error(es):`);
    for (const error of result.errors) {
      console.error(`  - ${error}`);
    }
    process.exitCode = 1;
    return;
  }

  writePackage(result, copying, manifest.sources);
  console.log(`Paquete ${CONTENT_VERSION}: ${String(result.words.length)} palabras, ${String(Object.keys(result.characters).length)} caracteres.`);
}

function writePackage(pkg: ContentPackage, copying: Buffer, sources: readonly SourceEntry[]): void {
  mkdirSync(join(OUT_DIR, 'licencias'), { recursive: true });
  const words = { schema: pkg.schema, version: pkg.version, level: pkg.level, lessons: pkg.lessons, words: pkg.words };
  const characters = { schema: pkg.schema, version: pkg.version, characters: pkg.characters };
  writeJson(join(OUT_DIR, 'palabras.json'), words);
  writeJson(join(OUT_DIR, 'caracteres.json'), characters);
  writeFileSync(join(OUT_DIR, 'licencias', 'make-me-a-hanzi-COPYING.txt'), copying);
  writeFileSync(join(OUT_DIR, 'licencias', 'LEEME.md'), licenseNotes(sources));
  writeJson(join(OUT_DIR, 'manifiesto.json'), {
    name: 'memozi-hsk1',
    schema: pkg.schema,
    version: pkg.version,
    level: pkg.level,
    files: ['palabras.json', 'caracteres.json', 'licencias/LEEME.md'],
    sources: sources.map((s) => ({ name: s.name, license: s.license, sha256: s.sha256 })),
  });
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function licenseNotes(sources: readonly SourceEntry[]): string {
  const lines = sources.map((s) => `- **${s.name}**: ${s.license}. ${s.licenseUrl}`);
  return [
    '# Licencias de los datos del paquete HSK 1',
    '',
    'El código de MemoZi es AGPLv3. Los datos tienen licencias propias que se conservan aparte (ADR-0006):',
    '',
    ...lines,
    '',
    'Las definiciones en español son una traducción propia a partir de CC-CEDICT y se publican bajo CC BY-SA 4.0.',
    '',
  ].join('\n');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
