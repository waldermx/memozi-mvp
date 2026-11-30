/**
 * Ajustes del estudiante (RF-13, HU-11). El ritmo fija cuántas palabras nuevas
 * entran por sesión; los demás ajustes solo cambian la presentación.
 */

export type Pace = 'relajado' | 'estandar' | 'intensivo';
/** Pop y Té son RF-17 (Could): fuera del MVP. Solo se ofrecen Calma y su variante oscura. */
export type Theme = 'calma' | 'calma-oscuro';
export type DominantHand = 'derecha' | 'izquierda';
export type TextSize = 'normal' | 'grande' | 'muy-grande';

export interface SettingValues {
  readonly pace: Pace;
  readonly theme: Theme;
  readonly dominantHand: DominantHand;
  readonly textSize: TextSize;
}

export type SettingField = keyof SettingValues;

export interface Settings extends SettingValues {
  readonly updatedAtMs: Readonly<Record<SettingField, number>>;
}

export const DEFAULT_SETTINGS: Settings = {
  pace: 'estandar',
  theme: 'calma',
  dominantHand: 'derecha',
  textSize: 'normal',
  updatedAtMs: { pace: 0, theme: 0, dominantHand: 0, textSize: 0 },
};

export function changeSetting<F extends SettingField>(settings: Settings, _field: F, _value: SettingValues[F], _nowMs: number): Settings {
  return settings;
}

export function mergeSettings(local: Settings, _incoming: Settings): Settings {
  return local;
}

export function normalizeSettings(_stored: unknown): Settings {
  return DEFAULT_SETTINGS;
}

/** Valores provisionales de los ritmos; ver ADR-0011. */
const NEW_WORDS: Readonly<Record<Pace, number>> = { relajado: 5, estandar: 10, intensivo: 20 };

export function newWordsPerSession(pace: Pace): number {
  return NEW_WORDS[pace];
}
