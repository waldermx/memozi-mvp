/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import type { CharacterStrokes, ContentCatalog, ContentWord, ProgressRepository, StrokeSource } from '../../application/ports';
import { localDaysBetween } from '../../domain/calendar';
import type { HskLevel } from '../../domain/levels';
import { DEFAULT_SETTINGS } from '../../domain/settings';
import { es } from '../../i18n/es';
import { format } from '../../i18n/format';
import type { Pronunciacion } from '../audio';
import { proximoTexto } from '../diccionario';

/**
 * Piezas que comparten los controladores de la interfaz (H-13 y ADR-0052): el índice de palabras,
 * los trazos de una palabra, su pronunciación y el texto del próximo repaso. Cada una recibe sus
 * dependencias explícitas, sin leer el estado de `startApp`.
 */

/** Un carácter de la palabra con sus trazos (Tabla 9, Carácter). */
export interface Pieza {
  readonly character: string;
  readonly data: CharacterStrokes;
}

export interface IndicePalabras {
  /** Las palabras del catálogo por id; el índice se rehace si el catálogo devuelve una lista nueva. */
  porId(): ReadonlyMap<string, ContentWord>;
  /** RF-15 y ADR-0041: los niveles con palabras en el catálogo, de menor a mayor. */
  niveles(): HskLevel[];
}

export function crearIndicePalabras(catalog: ContentCatalog): IndicePalabras {
  throw new Error('Not implemented');
}

/** Los trazos de cada carácter de la palabra; falla si el paquete no trae alguno (RNF-05). */
export function piezasDe(characterData: StrokeSource, word: ContentWord): Pieza[] {
  throw new Error('Not implemented');
}

export interface AudioDePalabra {
  /** ADR-0036 y ADR-0029: la palabra tiene grabación o hay voz local, y el audio está activado (ADR-0028). */
  activo(word: ContentWord): Promise<boolean>;
  decir(word: ContentWord): void;
}

export function crearAudioDePalabra(p: { pronunciacion: Pronunciacion; progress: Pick<ProgressRepository, 'getSettings'> }): AudioDePalabra {
  throw new Error('Not implemented');
}

/** ADR-0047: los repasos están disponibles durante todo el día local; `null` si no hay próximo. */
export function textoCuando(clock: { nowMs(): number; utcOffsetMinutes(atMs: number): number }, ms: number | null): string | null {
  throw new Error('Not implemented');
}
