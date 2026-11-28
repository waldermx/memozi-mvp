/**
 * Ajustes del estudiante (RF-13, HU-11). El ritmo fija cuántas palabras nuevas
 * entran por sesión; los demás ajustes solo cambian la presentación.
 */

export type Pace = 'relajado' | 'estandar' | 'intensivo';
/** Pop y Té son RF-17 (Could): fuera del MVP. Solo se ofrecen Calma y su variante oscura. */
export type Theme = 'calma' | 'calma-oscuro';
export type DominantHand = 'derecha' | 'izquierda';
export type TextSize = 'normal' | 'grande' | 'muy-grande';

export interface Settings {
  readonly pace: Pace;
  readonly theme: Theme;
  readonly dominantHand: DominantHand;
  readonly textSize: TextSize;
}

export const DEFAULT_SETTINGS: Settings = {
  pace: 'estandar',
  theme: 'calma',
  dominantHand: 'derecha',
  textSize: 'normal',
};

/** Valores provisionales de los ritmos; ver ADR-0011. */
const NEW_WORDS: Readonly<Record<Pace, number>> = { relajado: 5, estandar: 10, intensivo: 20 };

export function newWordsPerSession(pace: Pace): number {
  return NEW_WORDS[pace];
}
