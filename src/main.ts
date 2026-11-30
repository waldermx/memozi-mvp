import { openProgressStore } from './adapters/storage/indexeddb-progress';
import { createTsFsrsScheduler } from './adapters/scheduling/ts-fsrs-scheduler';
import { catalogFromPackage, type PackageWordsFile } from './adapters/content/package-catalog';
import { createCharacterLoader, type CharactersFile } from './adapters/content/character-loader';
import { ensureDeviceId } from './application/session-use-cases';
import { startApp } from './ui/app';
import { es } from './i18n/es';
import './styles.css';

/** Composición de dependencias: el único lugar que conoce todos los adaptadores (ADR-0003). */

const CONTENT_BASE = `${import.meta.env.BASE_URL}content/hsk1/`;
const SCHEDULER_VERSION = 'fsrs-6';

async function fetchJson<T>(file: string): Promise<T> {
  const response = await fetch(`${CONTENT_BASE}${file}`);
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} al leer ${file}`);
  }
  return (await response.json()) as T;
}

/**
 * El borrador guardaba el identificador del dispositivo en localStorage; si existe, se conserva
 * para que los repasos ya hechos sigan atribuidos al mismo dispositivo.
 */
const LEGACY_DEVICE_KEY = 'memozi.dispositivo';

async function main(): Promise<void> {
  const root = document.getElementById('app');
  if (root === null) {
    throw new Error('Falta el contenedor #app');
  }
  root.textContent = es.app.cargando;
  try {
    const [words, characters, progress] = await Promise.all([
      fetchJson<PackageWordsFile>('palabras.json'),
      fetchJson<CharactersFile>('caracteres.json'),
      openProgressStore(),
    ]);
    const loadCharacter = createCharacterLoader(characters);
    const legacy = localStorage.getItem(LEGACY_DEVICE_KEY);
    const ids = { newId: () => crypto.randomUUID() };
    const deviceId = await ensureDeviceId({ progress, ids: legacy === null ? ids : { newId: () => legacy } });
    startApp(root, {
      progress,
      scheduler: createTsFsrsScheduler(),
      clock: { nowMs: () => Date.now(), utcOffsetMinutes: (ms) => -new Date(ms).getTimezoneOffset() },
      ids,
      catalog: catalogFromPackage(words),
      characterData: loadCharacter,
      deviceId,
      schedulerVersion: SCHEDULER_VERSION,
    });
  } catch (error: unknown) {
    console.error(error);
    root.textContent = es.app.errorCarga;
  }
}

void main();
