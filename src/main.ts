import { openProgressStore } from './adapters/storage/indexeddb-progress';
import { createTsFsrsScheduler, SCHEDULER_VERSION } from './adapters/scheduling/ts-fsrs-scheduler';
import type { PackageWordsFile } from './adapters/content/package-catalog';
import type { CharactersFile } from './adapters/content/character-loader';
import { createLevelCatalog } from './adapters/content/level-catalog';
import { ALL_LEVELS, type HskLevel } from './domain/levels';
import { crearPronunciacion, crearReproductor, guardarAlSonar } from './ui/audio';
import { crearVoz } from './ui/voz';
import { ensureDeviceId } from './application/session-use-cases';
import { migrateScheduler } from './application/scheduler-migration';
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

/** RF-15 y ADR-0041: los seis niveles se cargan del paquete local, precacheado por la PWA (ADR-0014). */
const BASE = import.meta.env.BASE_URL;
const contentBase = (level: number): string => `${BASE}content/hsk${String(level)}/`;
/**
 * ADR-0041, regla 4: leer los trazos de los seis niveles al arrancar (unos 12 MB) pasaba de 3 s en la
 * primera visita. Al arrancar se leen solo los de HSK 1 a 3.
 */
const TRAZOS_AL_ARRANCAR: readonly HskLevel[] = [1, 2, 3];
const TRAZOS_DESPUES: readonly HskLevel[] = ALL_LEVELS.filter((level) => !TRAZOS_AL_ARRANCAR.includes(level));

/**
 * ADR-0041: quien había descargado HSK 4 a 6 con la versión anterior (ADR-0037) tiene sus cachés;
 * esos archivos ya están en la precaché, así que se liberan.
 */
function borrarCachesDeNiveles(): void {
  if (nativo || typeof caches === 'undefined') {
    return;
  }
  for (const nivel of [4, 5, 6]) {
    void caches.delete(`memozi-hsk${String(nivel)}`).catch(() => false);
  }
}

async function fetchJson<T>(level: number, file: string): Promise<T> {
  const response = await fetch(`${contentBase(level)}${file}`);
  if (!response.ok) {
    throw new Error(`HTTP ${String(response.status)} while reading ${file}`);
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
    throw new Error('Missing #app container');
  }
  root.textContent = es.app.cargando;
  try {
    const [words, characters, progress] = await Promise.all([
      Promise.all(ALL_LEVELS.map((level) => fetchJson<PackageWordsFile>(level, 'palabras.json'))),
      Promise.all(TRAZOS_AL_ARRANCAR.map((level) => fetchJson<CharactersFile>(level, 'caracteres.json'))),
      // H-21: con otra pestaña abierta, avisar en vez de quedarse en «Cargando…».
      openProgressStore('memozi', {
        bloqueada: () => { root.textContent = es.app.otraPestana; },
        cerrada: () => { root.textContent = es.app.recargar; },
      }),
    ]);
    borrarCachesDeNiveles();
    const catalogo = createLevelCatalog(words, characters);
    // ADR-0041, regla 4: los trazos de HSK 4 a 6 llegan en segundo plano; la ficha y la sesión los
    // esperan solo si la palabra es de esos niveles.
    const trazosListos = Promise.all(
      TRAZOS_DESPUES.map(async (level) => { catalogo.addCharacters(await fetchJson<CharactersFile>(level, 'caracteres.json')); }),
    ).then(
      () => undefined,
      (error: unknown) => { console.error(error); },
    );
    const legacy = localStorage.getItem(LEGACY_DEVICE_KEY);
    const ids = { newId: () => crypto.randomUUID() };
    const deviceId = await ensureDeviceId({ progress, ids: legacy === null ? ids : { newId: () => legacy } });
    const scheduler = createTsFsrsScheduler();
    // ADR-0045: si cambió la versión del planificador, las tarjetas se recalculan antes de armar la cola.
    await migrateScheduler({ progress, scheduler, schedulerVersion: SCHEDULER_VERSION });
    startApp(root, {
      progress,
      scheduler,
      clock: { nowMs: () => Date.now(), utcOffsetMinutes: (ms) => -new Date(ms).getTimezoneOffset() },
      ids,
      catalog: catalogo,
      characterData: catalogo.strokes,
      trazosDe: (level) => (TRAZOS_AL_ARRANCAR.includes(level) ? Promise.resolve() : trazosListos),
      deviceId,
      schedulerVersion: SCHEDULER_VERSION,
      instalacion,
      atras,
      // HU-12, pedido n.º 34 y ADR-0033: en el APK no hay descargas; «Guardar como» de Android.
      guardarArchivo: selector === null ? guardarEnNavegador(document, URL) : guardarConSelector(selector),
      abrirArchivo: selector === null ? null : abrirConSelector(selector),
      // ADR-0036: la grabación de audio-cmn y, sin ella, la voz local del sistema (ADR-0029).
      // ADR-0041, regla 2: en la PWA, la grabación de HSK 4 a 6 se trae completa antes de sonar, así se guarda.
      pronunciacion: crearPronunciacion({ voz: crearVoz(), reproductor: nativo ? crearReproductor() : guardarAlSonar(crearReproductor(), (url) => fetch(url)), base: BASE }),
    });
  } catch (error: unknown) {
    console.error(error);
    root.textContent = es.app.errorCarga;
  }
}

void main();
