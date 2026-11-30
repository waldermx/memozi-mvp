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

const FIELDS: readonly SettingField[] = ['pace', 'theme', 'dominantHand', 'textSize'];

/** Valores admitidos por campo; un valor desconocido (datos viejos o dañados) se descarta. */
const ALLOWED: { readonly [F in SettingField]: readonly SettingValues[F][] } = {
  pace: ['relajado', 'estandar', 'intensivo'],
  theme: ['calma', 'calma-oscuro'],
  dominantHand: ['derecha', 'izquierda'],
  textSize: ['normal', 'grande', 'muy-grande'],
};

/** Tabla 9: cada cambio lleva su propia fecha, para fusionar campo por campo (§4.4). */
export function changeSetting<F extends SettingField>(settings: Settings, field: F, value: SettingValues[F], nowMs: number): Settings {
  return { ...settings, [field]: value, updatedAtMs: { ...settings.updatedAtMs, [field]: nowMs } };
}

function pick(field: SettingField, local: Settings, incoming: Settings): Settings {
  const a = local.updatedAtMs[field];
  const b = incoming.updatedAtMs[field];
  // En un empate se elige el valor mayor como texto, para que ambos dispositivos converjan.
  const incomingWins = b > a || (b === a && incoming[field] > local[field]);
  return incomingWins ? { ...local, [field]: incoming[field], updatedAtMs: { ...local.updatedAtMs, [field]: b } } : local;
}

/**
 * §4.4: «Los ajustes son la única excepción: ahí sí se aplica el cambio más reciente de cada
 * campo». Conmutativa e idempotente, como la unión de repasos.
 */
export function mergeSettings(local: Settings, incoming: Settings): Settings {
  return FIELDS.reduce((acc, field) => pick(field, acc, incoming), local);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeField(field: SettingField, stored: Record<string, unknown>, dates: Record<string, unknown>): Partial<Settings> {
  const value = stored[field];
  const date = dates[field];
  const allowed = (ALLOWED[field] as readonly unknown[]).includes(value);
  return {
    [field]: allowed ? value : DEFAULT_SETTINGS[field],
    updatedAtMs: { [field]: allowed && typeof date === 'number' && Number.isFinite(date) ? date : 0 },
  } as Partial<Settings>;
}

/**
 * Lee ajustes guardados o importados. Los del borrador no traen fechas: se les asigna 0, de modo
 * que cualquier cambio posterior gana. Un valor desconocido vuelve al predeterminado.
 */
export function normalizeSettings(stored: unknown): Settings {
  const values = isRecord(stored) ? stored : {};
  const dates = isRecord(values.updatedAtMs) ? values.updatedAtMs : {};
  let result: Settings = DEFAULT_SETTINGS;
  for (const field of FIELDS) {
    const part = normalizeField(field, values, dates);
    result = { ...result, ...part, updatedAtMs: { ...result.updatedAtMs, ...part.updatedAtMs } };
  }
  return result;
}

/** Valores provisionales de los ritmos; ver ADR-0011. */
const NEW_WORDS: Readonly<Record<Pace, number>> = { relajado: 5, estandar: 10, intensivo: 20 };

export function newWordsPerSession(pace: Pace): number {
  return NEW_WORDS[pace];
}
