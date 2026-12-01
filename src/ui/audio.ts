import type { PronunciationSource } from '../domain/speech';
import type { HskLevel } from '../domain/levels';
import type { Voz } from './voz';

/** ADR-0036: palabra con su grabación opcional (ruta dentro del paquete del nivel). */
export interface PalabraConAudio {
  readonly simplified: string;
  readonly level: HskLevel;
  readonly audio?: string;
}

export interface Reproductor {
  reproducir(url: string): Promise<void>;
}

export interface Pronunciacion {
  fuente(palabra: PalabraConAudio): PronunciationSource | null;
  decir(palabra: PalabraConAudio): Promise<void>;
}

interface Medio {
  src: string;
  playbackRate: number;
  play(): Promise<void>;
  pause(): void;
}

export function urlDeAudio(_base: string, _palabra: { readonly level: HskLevel; readonly audio?: string }): string | null {
  return null;
}

export function crearReproductor(_crear: (src: string) => Medio = (src) => new Audio(src)): Reproductor {
  return { reproducir: () => Promise.resolve() };
}

export function crearPronunciacion(_p: { voz: Voz; reproductor: Reproductor; base: string }): Pronunciacion {
  return { fuente: () => null, decir: () => Promise.resolve() };
}
