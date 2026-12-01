import { pronunciationSource, type PronunciationSource } from '../domain/speech';
import type { HskLevel } from '../domain/levels';
import type { Voz } from './voz';

/**
 * ADR-0036, regla 6 (revisa la regla 1 del ADR-0029): la pronunciación sale de la grabación de
 * audio-cmn si la palabra la tiene, y si no, de la voz local del sistema. Si la grabación no se
 * puede reproducir (un archivo que falta, un formato no admitido), cae a la voz.
 */

/** Palabra con su grabación opcional (ruta dentro del paquete del nivel). */
export interface PalabraConAudio {
  readonly simplified: string;
  readonly level: HskLevel;
  readonly audio?: string;
}

export interface Reproductor {
  reproducir(url: string): Promise<void>;
}

export interface Pronunciacion {
  /** De dónde saldría la pronunciación, sin mirar el ajuste Audio. */
  fuente(palabra: PalabraConAudio): PronunciationSource | null;
  decir(palabra: PalabraConAudio): Promise<void>;
  /** Hay voz local en chino (para el interruptor Audio cuando ninguna palabra tiene grabación). */
  hayVoz(): boolean;
}

interface Medio {
  src: string;
  playbackRate: number;
  play(): Promise<void>;
  pause(): void;
}

export function urlDeAudio(base: string, palabra: { readonly level: HskLevel; readonly audio?: string }): string | null {
  return palabra.audio === undefined ? null : `${base}content/hsk${String(palabra.level)}/${palabra.audio}`;
}

/** Un solo `<audio>` a la vez: tocar otra palabra detiene la anterior. Grabaciones a velocidad 1. */
export function crearReproductor(crear: (src: string) => Medio = (src) => new Audio(src)): Reproductor {
  let actual: Medio | null = null;
  return {
    reproducir: (url) => {
      actual?.pause();
      const medio = crear(url);
      medio.playbackRate = 1;
      actual = medio;
      return medio.play();
    },
  };
}

export function crearPronunciacion(p: { voz: Voz; reproductor: Reproductor; base: string }): Pronunciacion {
  const fuente = (palabra: PalabraConAudio): PronunciationSource | null =>
    pronunciationSource({ recording: palabra.audio !== undefined, localVoice: p.voz.disponible(), audioOn: true });
  return {
    fuente,
    hayVoz: () => p.voz.disponible(),
    decir: async (palabra) => {
      const url = urlDeAudio(p.base, palabra);
      if (url !== null) {
        try {
          await p.reproductor.reproducir(url);
          return;
        } catch (error: unknown) {
          console.error(error);
        }
      }
      if (p.voz.disponible()) {
        p.voz.decir(palabra.simplified);
      }
    },
  };
}

/** ADR-0041, regla 2: grabaciones que el service worker guarda al sonar (vite.config.ts). */
export const AUDIO_FUERA_DE_LA_PRECACHE = /\/content\/hsk[456]\/audio\//;

/**
 * ADR-0041, regla 2: la grabación de HSK 4 a 6 no va en la precaché. Antes de sonarla se trae
 * completa (sin rango), así el service worker la guarda y después suena sin conexión.
 */
export function guardarAlSonar(reproductor: Reproductor, traer: (url: string) => Promise<{ readonly ok: boolean }>): Reproductor {
  return {
    reproducir: async (url) => {
      if (AUDIO_FUERA_DE_LA_PRECACHE.test(url)) {
        const respuesta = await traer(url);
        if (!respuesta.ok) {
          throw new Error(`No se pudo traer ${url}`);
        }
      }
      await reproductor.reproducir(url);
    },
  };
}
