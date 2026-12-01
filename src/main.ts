import { openProgressStore } from './adapters/storage/indexeddb-progress';
import { createTsFsrsScheduler } from './adapters/scheduling/ts-fsrs-scheduler';
import { catalogFromPackages, type PackageWordsFile } from './adapters/content/package-catalog';
import { createCharacterLoader, type CharactersFile } from './adapters/content/character-loader';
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

/** RF-15: los tres niveles se cargan del paquete local, precacheado por la PWA (ADR-0014). */
const LEVELS = [1, 2, 3] as const;
const contentBase = (level: number): string => `${import.meta.env.BASE_URL}content/hsk${String(level)}/`;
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
    const [words, characters, progress] = await Promise.all([
      Promise.all(LEVELS.map((level) => fetchJson<PackageWordsFile>(level, 'palabras.json'))),
      Promise.all(LEVELS.map((level) => fetchJson<CharactersFile>(level, 'caracteres.json'))),
      openProgressStore(),
    ]);
    const loadCharacter = createCharacterLoader({ characters: Object.assign({}, ...characters.map((file) => file.characters)) as CharactersFile['characters'] });
    const legacy = localStorage.getItem(LEGACY_DEVICE_KEY);
    const ids = { newId: () => crypto.randomUUID() };
    const deviceId = await ensureDeviceId({ progress, ids: legacy === null ? ids : { newId: () => legacy } });
    startApp(root, {
      progress,
      scheduler: createTsFsrsScheduler(),
      clock: { nowMs: () => Date.now(), utcOffsetMinutes: (ms) => -new Date(ms).getTimezoneOffset() },
      ids,
      catalog: catalogFromPackages(words),
      characterData: loadCharacter,
      deviceId,
      schedulerVersion: SCHEDULER_VERSION,
      instalacion,
      atras,
      // HU-12, pedido n.º 34 y ADR-0033: en el APK no hay descargas; «Guardar como» de Android.
      guardarArchivo: selector === null ? guardarEnNavegador(document, URL) : guardarConSelector(selector),
      abrirArchivo: selector === null ? null : abrirConSelector(selector),
    });
  } catch (error: unknown) {
    console.error(error);
    root.textContent = es.app.errorCarga;
  }
}

void main();
