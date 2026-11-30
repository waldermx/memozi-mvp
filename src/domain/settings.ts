import type { HelpStage } from './help-stage';

/**
 * Ajustes del estudiante (RF-13, HU-11, ADR-0028). El ritmo fija cuántas palabras nuevas entran por
 * día; el nivel, de qué nivel HSK salen; el nivel de ayuda, con qué etapa empiezan. Los demás solo
 * cambian la presentación.
 */

export type Pace = 'relajado' | 'estandar' | 'intensivo';
/** RF-17 y ADR-0028: tres temas de Penpot; el modo elige la variante clara u oscura. */
export type Theme = 'calma' | 'pop' | 'te';
export type ThemeMode = 'claro' | 'oscuro' | 'sistema';
export type TextSize = 'normal' | 'grande' | 'muy-grande';
export type HskLevel = 1 | 2 | 3;

export interface SettingValues {
  readonly pace: Pace;
  /** ADR-0028, regla 2: nivel del que salen las palabras nuevas (punto de partida). */
  readonly newWordsLevel: HskLevel;
  /** ADR-0028, regla 3: etapa con la que empiezan las palabras nuevas («nivel de ayuda» de Penpot). */
  readonly initialHelp: HelpStage;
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

const FIELDS: readonly SettingField[] = ['pace', 'newWordsLevel', 'initialHelp', 'theme', 'mode', 'textSize', 'audio', 'reduceMotion'];

/** Penpot: HSK 1, trazos guía, estándar, Calma claro y audio activado (Pressman, 2010, p. 315). */
export const DEFAULT_VALUES: SettingValues = {
  pace: 'estandar',
  newWordsLevel: 1,
  initialHelp: 'guia',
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
  newWordsLevel: [1, 2, 3],
  initialHelp: ['guia', 'contorno', 'lienzo'],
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
 * que ya no existen (la mano dominante, ADR-0028) se descartan.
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
