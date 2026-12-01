/**
 * Ajustes del estudiante (RF-13, HU-11, ADR-0028). El ritmo fija cuántas palabras nuevas entran por
 * día y el nivel, de qué nivel HSK salen. Los demás solo cambian la presentación. El «nivel de
 * ayuda» de Penpot se quitó al revisar el ADR-0028 (decisión del autor, 2026-11-30): las palabras
 * nuevas siguen la progresión guía → contorno → en blanco (ADR-0018).
 */

export type Pace = 'relajado' | 'estandar' | 'intensivo';
/** RF-17 y ADR-0028: tres temas de Penpot; el modo elige la variante clara u oscura. */
export type Theme = 'calma' | 'pop' | 'te';
export type ThemeMode = 'claro' | 'oscuro' | 'sistema';
export type TextSize = 'normal' | 'grande' | 'muy-grande';
import type { HskLevel } from './levels';

export type { HskLevel };

export interface SettingValues {
  readonly pace: Pace;
  /** ADR-0028, regla 2: nivel del que salen las palabras nuevas (punto de partida). */
  readonly newWordsLevel: HskLevel;
  /** ADR-0042: niveles de los que salen las palabras nuevas, sin repetir y en orden. */
  readonly practiceLevels: readonly HskLevel[];
  readonly theme: Theme;
  readonly mode: ThemeMode;
  readonly textSize: TextSize;
  /** HU-18: solo se ofrece si el dispositivo tiene una voz en chino. */
  readonly audio: boolean;
  readonly reduceMotion: boolean;
}

export type SettingField = keyof SettingValues;

export interface Settings extends SettingValues {
  readonly updatedAtMs: Readonly<Record<SettingField, number>>;
}

const FIELDS: readonly SettingField[] = ['pace', 'newWordsLevel', 'theme', 'mode', 'textSize', 'audio', 'reduceMotion'];

/** Penpot: HSK 1, estándar, Calma claro y audio activado (Pressman, 2010, p. 315). */
export const DEFAULT_VALUES: SettingValues = {
  pace: 'estandar',
  newWordsLevel: 1,
  practiceLevels: [1],
  theme: 'calma',
  mode: 'claro',
  textSize: 'normal',
  audio: true,
  reduceMotion: false,
};

function datedAll(values: SettingValues, atMs: number): Settings {
  return { ...values, updatedAtMs: Object.fromEntries(FIELDS.map((f) => [f, atMs])) as Record<SettingField, number> };
}

export const DEFAULT_SETTINGS: Settings = datedAll(DEFAULT_VALUES, 0);

/**
 * Valores admitidos por campo; un valor desconocido (datos viejos o dañados) se descarta. Cada
 * ajuste ofrece como máximo tres opciones (HU-11).
 */
const ALLOWED: { readonly [F in SettingField]: readonly SettingValues[F][] } = {
  pace: ['relajado', 'estandar', 'intensivo'],
  // ADR-0037, regla 7: HSK 4 a 6 solo se ofrecen si están descargados, pero el valor se conserva.
  newWordsLevel: [1, 2, 3, 4, 5, 6],
  practiceLevels: [],
  theme: ['calma', 'pop', 'te'],
  mode: ['claro', 'oscuro', 'sistema'],
  textSize: ['normal', 'grande', 'muy-grande'],
  audio: [true, false],
  reduceMotion: [true, false],
};

/** Tabla 9: cada cambio lleva su propia fecha, para fusionar campo por campo (§4.4). */
export function changeSetting<F extends SettingField>(settings: Settings, field: F, value: SettingValues[F], nowMs: number): Settings {
  return { ...settings, [field]: value, updatedAtMs: { ...settings.updatedAtMs, [field]: nowMs } };
}

/**
 * Tabla 7: «restablecer valores». ADR-0028, regla 8: cada campo vuelve a su predeterminado con la
 * fecha del restablecimiento, para que un respaldo anterior no lo deshaga al fusionar (§4.4).
 */
export function resetSettings(_settings: Settings, nowMs: number): Settings {
  return datedAll(DEFAULT_VALUES, nowMs);
}

/** ADR-0028, regla 4: el atributo data-theme de <html>, con «sistema» resuelto por el dispositivo. */
export function themeAttribute(theme: Theme, mode: ThemeMode, systemDark: boolean): string {
  const dark = mode === 'oscuro' || (mode === 'sistema' && systemDark);
  return dark ? `${theme}-oscuro` : theme;
}

function pick(field: SettingField, local: Settings, incoming: Settings): Settings {
  const a = local.updatedAtMs[field];
  const b = incoming.updatedAtMs[field];
  // En un empate se elige el valor mayor como texto, para que ambos dispositivos converjan.
  const incomingWins = b > a || (b === a && String(incoming[field]) > String(local[field]));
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

/**
 * ADR-0028, regla 9: antes había un solo tema «calma-oscuro». Se lee como Calma en modo oscuro, y el
 * modo hereda la fecha del tema.
 */
function upgradeLegacy(values: Record<string, unknown>, dates: Record<string, unknown>): [Record<string, unknown>, Record<string, unknown>] {
  if (values.theme !== 'calma-oscuro') {
    return [values, dates];
  }
  return [
    { ...values, theme: 'calma', mode: values.mode ?? 'oscuro' },
    { ...dates, mode: dates.mode ?? dates.theme },
  ];
}

/**
 * Lee ajustes guardados o importados. Los del borrador no traen fechas: se les asigna 0, de modo
 * que cualquier cambio posterior gana. Un valor desconocido vuelve al predeterminado, y los campos
 * que ya no existen (la mano dominante y el nivel de ayuda, ADR-0028) se descartan.
 */
export function normalizeSettings(stored: unknown): Settings {
  const raw = isRecord(stored) ? stored : {};
  const [values, dates] = upgradeLegacy(raw, isRecord(raw.updatedAtMs) ? raw.updatedAtMs : {});
  const result: Record<string, unknown> = {};
  const updatedAtMs: Record<string, number> = {};
  for (const field of FIELDS) {
    const value = values[field];
    const date = dates[field];
    const allowed = (ALLOWED[field] as readonly unknown[]).includes(value);
    result[field] = allowed ? value : DEFAULT_VALUES[field];
    updatedAtMs[field] = allowed && typeof date === 'number' && Number.isFinite(date) ? date : 0;
  }
  return { ...(result as unknown as SettingValues), updatedAtMs: updatedAtMs as Record<SettingField, number> };
}

/** ADR-0028 y propuesta n.º 9: los ritmos de Penpot (antes 5, 10 y 20; ADR-0011). */
const NEW_WORDS: Readonly<Record<Pace, number>> = { relajado: 5, estandar: 10, intensivo: 15 };

export function newWordsPerDay(pace: Pace): number {
  return NEW_WORDS[pace];
}
