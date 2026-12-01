import { openProgressStore } from './adapters/storage/indexeddb-progress';
import { createTsFsrsScheduler } from './adapters/scheduling/ts-fsrs-scheduler';
import type { PackageWordsFile } from './adapters/content/package-catalog';
import type { CharactersFile } from './adapters/content/character-loader';
import { createLevelCatalog, type LevelCatalog, type LevelPackage } from './adapters/content/level-catalog';
import { createCacheLevelStore, createFetchLevelSource, readLevelJson, webCryptoSha256 } from './adapters/content/cache-levels';
import { downloadLevel } from './application/level-download';
import { BASE_LEVELS, DOWNLOADABLE_LEVELS, levelState, usableLevel, type DownloadableLevel, type LevelState } from './domain/levels';
import type { NivelesApp } from './ui/niveles';
import { crearPronunciacion, crearReproductor } from './ui/audio';
import { crearVoz } from './ui/voz';
import { ensureDeviceId } from './application/session-use-cases';
import { startApp } from './ui/app';
import { escucharInstalacion } from './ui/instalacion';
import { conectarHistorial, crearAtras } from './ui/atras';
import { registrarServiceWorker } from './ui/plataforma';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { abrirConSelector, guardarConSelector, guardarEnNavegador, type SelectorDeArchivo } from './ui/respaldo';
import { es } from './i18n/es';
import './ui/tema/fuentes.css';
import './ui/tema/tokens.css';
import './styles.css';

/** Composición de dependencias: el único lugar que conoce todos los adaptadores (ADR-0003). */

/** RF-15: HSK 1 a 3 se cargan del paquete local, precacheado por la PWA (ADR-0014). */
const BASE = import.meta.env.BASE_URL;
const contentBase = (level: number): string => `${BASE}content/hsk${String(level)}/`;

/** ADR-0037: índice precacheado de los niveles descargables (content:build). */
interface IndiceDeNiveles {
  readonly version: string;
  readonly niveles: readonly { readonly nivel: number; readonly palabras: number; readonly bytes: number }[];
}

async function leerIndice(): Promise<IndiceDeNiveles> {
  try {
    const response = await fetch(`${BASE}content/niveles.json`);
    return response.ok ? ((await response.json()) as IndiceDeNiveles) : { version: '', niveles: [] };
  } catch {
    return { version: '', niveles: [] };
  }
}

/**
 * ADR-0037: HSK 4 a 6. En el APK vienen en `assets` (regla 5); en la PWA se cargan los descargados
 * por completo, desde su caché. Devuelve el puerto que usa la pantalla de Ajustes.
 */
async function prepararNiveles(catalogo: LevelCatalog, indice: IndiceDeNiveles): Promise<NivelesApp> {
  const storage = !nativo && typeof caches !== 'undefined' ? caches : null;
  const store = storage === null ? null : createCacheLevelStore(storage, BASE);
  const cargar = async (level: DownloadableLevel): Promise<LevelPackage> => {
    const [words, characters] = await Promise.all([
      readLevelJson<PackageWordsFile>(storage, fetch, BASE, level, 'palabras.json'),
      readLevelJson<CharactersFile>(storage, fetch, BASE, level, 'caracteres.json'),
    ]);
    return { words, characters };
  };
  const estados = new Map<DownloadableLevel, LevelState>();
  await Promise.all(
    DOWNLOADABLE_LEVELS.filter((level) => indice.niveles.some((n) => n.nivel === level)).map(async (level) => {
      if (store === null && !nativo) {
        return;
      }
      const version = store === null ? null : await store.downloadedVersion(level);
      const estado = levelState({ bundled: nativo, indexVersion: indice.version, downloadedVersion: version });
      if (usableLevel(estado)) {
        try {
          catalogo.add(await cargar(level));
        } catch (error: unknown) {
          // Un APK compilado sin `content:build` no trae el nivel; en la PWA, la caché pudo borrarse.
          console.error(error);
          if (nativo) {
            return;
          }
          estados.set(level, 'no-descargado');
          return;
        }
      }
      estados.set(level, estado);
    }),
  );
  const sha256 = webCryptoSha256(crypto.subtle);
  const source = createFetchLevelSource(fetch.bind(window), BASE);
  return {
    estados: () =>
      Promise.resolve(
        DOWNLOADABLE_LEVELS.flatMap((level) => {
          const estado = estados.get(level);
          const entrada = indice.niveles.find((n) => n.nivel === level);
          return estado === undefined || entrada === undefined ? [] : [{ level, estado, palabras: entrada.palabras, bytes: entrada.bytes }];
        }),
      ),
    descargar: async (level, onAvance) => {
      if (store === null) {
        throw new Error('Este navegador no permite guardar niveles');
      }
      // Que el navegador no borre el nivel por falta de espacio sin preguntar (Storage API).
      void navigator.storage.persist().catch(() => false);
      await downloadLevel({ source, store, sha256 }, level, (hechos, total) => { onAvance(total === 0 ? 1 : hechos / total); });
      catalogo.add(await cargar(level));
      estados.set(level, 'descargado');
    },
    borrar: async (level) => {
      await store?.clear(level);
      catalogo.remove(level);
      estados.set(level, 'no-descargado');
    },
  };
}
const SCHEDULER_VERSION = 'fsrs-6';

async function fetchJson<T>(level: number, file: string): Promise<T> {
  const response = await fetch(`${contentBase(level)}${file}`);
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

// Figura 2: el navegador puede ofrecer instalar antes de que termine de cargar el contenido.
const instalacion = escucharInstalacion();

// ADR-0033: el APK no usa el service worker; la PWA lo registra al cargar, como antes (ADR-0014).
const nativo = Capacitor.isNativePlatform();
window.addEventListener('load', () => { registrarServiceWorker({ nativo, sw: navigator.serviceWorker }); });

// Pedido n.º 34 y ADR-0033: plugin propio del APK para «Guardar como» y «Abrir» de Android.
const selector = nativo ? registerPlugin<SelectorDeArchivo>('GuardarArchivo') : null;

// Pedido n.º 12 y ADR-0033: el Atrás del sistema hace lo que la X o «Volver» de cada pantalla.
const atras = crearAtras(document);
if (nativo) {
  void App.addListener('backButton', () => {
    if (!atras.pulsar()) {
      void App.exitApp();
    }
  });
} else {
  conectarHistorial(atras, window);
}

async function main(): Promise<void> {
  const root = document.getElementById('app');
  if (root === null) {
    throw new Error('Falta el contenedor #app');
  }
  root.textContent = es.app.cargando;
  try {
    const [words, characters, progress, indice] = await Promise.all([
      Promise.all(BASE_LEVELS.map((level) => fetchJson<PackageWordsFile>(level, 'palabras.json'))),
      Promise.all(BASE_LEVELS.map((level) => fetchJson<CharactersFile>(level, 'caracteres.json'))),
      openProgressStore(),
      leerIndice(),
    ]);
    const catalogo = createLevelCatalog(words.map((file, i) => ({ words: file, characters: characters[i] ?? { characters: {} } })));
    const niveles = await prepararNiveles(catalogo, indice);
    const legacy = localStorage.getItem(LEGACY_DEVICE_KEY);
    const ids = { newId: () => crypto.randomUUID() };
    const deviceId = await ensureDeviceId({ progress, ids: legacy === null ? ids : { newId: () => legacy } });
    startApp(root, {
      progress,
      scheduler: createTsFsrsScheduler(),
      clock: { nowMs: () => Date.now(), utcOffsetMinutes: (ms) => -new Date(ms).getTimezoneOffset() },
      ids,
      catalog: catalogo,
      characterData: catalogo.strokes,
      deviceId,
      schedulerVersion: SCHEDULER_VERSION,
      instalacion,
      atras,
      // HU-12, pedido n.º 34 y ADR-0033: en el APK no hay descargas; «Guardar como» de Android.
      guardarArchivo: selector === null ? guardarEnNavegador(document, URL) : guardarConSelector(selector),
      abrirArchivo: selector === null ? null : abrirConSelector(selector),
      niveles,
      // ADR-0036: la grabación de audio-cmn y, sin ella, la voz local del sistema (ADR-0029).
      pronunciacion: crearPronunciacion({ voz: crearVoz(), reproductor: crearReproductor(), base: BASE }),
    });
  } catch (error: unknown) {
    console.error(error);
    root.textContent = es.app.errorCarga;
  }
}

void main();
