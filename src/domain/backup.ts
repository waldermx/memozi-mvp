import type { HelpStage } from './help-stage';
import { isStage, type LearningStages } from './learning-progress';
import { mergeReviews, type Review } from './review';
import { normalizeSettings, type Settings } from './settings';

/**
 * Respaldo por archivo (HU-12, RF-14). Usa el mismo formato y la misma fusión que la
 * sincronización futura (ADR-0007). Los errores son códigos; el texto sale de la traducción.
 */

export const BACKUP_FORMAT = 'memozi-respaldo';
/**
 * ADR-0046: el formato 4 admite «excelente» (ADR-0023 revisado), distingue las palabras marcadas como
 * conocidas de los repasos escritos y lleva las palabras agregadas (ADR-0032) y las etapas de las
 * palabras nuevas (ADR-0034). El 3 quedó reservado sin uso: se anunció en el ADR-0023 revisado, pero
 * ninguna compilación lo produjo. Se siguen leyendo el 1 y el 2.
 */
export const BACKUP_VERSION = 4;
const READABLE_VERSIONS: readonly unknown[] = [1, 2, 4];
const GRADES_BY_VERSION: Readonly<Record<number, readonly unknown[]>> = {
  1: ['again', 'good'],
  2: ['again', 'hard', 'good'],
  4: ['again', 'hard', 'good', 'easy'],
};

export interface Backup {
  readonly format: typeof BACKUP_FORMAT;
  readonly version: typeof BACKUP_VERSION;
  readonly exportedAtMs: number;
  readonly settings: Settings;
  readonly reviews: readonly Review[];
  readonly addedWords: readonly string[];
  readonly learningStages: Readonly<Record<string, HelpStage>>;
}

export type BackupError = 'formato-invalido' | 'version-no-soportada' | 'repaso-invalido';
export type ParseResult = { readonly ok: true; readonly backup: Backup } | { readonly ok: false; readonly error: BackupError };

export function createBackup(input: {
  reviews: readonly Review[];
  settings: Settings;
  exportedAtMs: number;
  addedWords?: readonly string[];
  learningStages?: LearningStages;
}): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAtMs: input.exportedAtMs,
    settings: input.settings,
    reviews: mergeReviews([], input.reviews),
    addedWords: [...(input.addedWords ?? [])],
    learningStages: Object.fromEntries(input.learningStages ?? []),
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReview(value: unknown, grades: readonly unknown[], version: number): value is Review {
  if (!isObject(value)) {
    return false;
  }
  return (
    typeof value.id === 'string' &&
    typeof value.wordId === 'string' &&
    typeof value.atMs === 'number' &&
    Number.isFinite(value.atMs) &&
    grades.includes(value.grade) &&
    isObject(value.errorsByChar) &&
    typeof value.hints === 'number' &&
    typeof value.durationMs === 'number' &&
    typeof value.deviceId === 'string' &&
    typeof value.schedulerVersion === 'string' &&
    (value.origen === undefined || (version === 4 && value.origen === 'omitida' && value.grade === 'easy'))
  );
}

/** Agregadas del formato 4; un archivo 4 anterior a la revisión del 2026-12-03 no las trae. */
function readAddedWords(value: unknown): string[] | null {
  if (value === undefined) {
    return [];
  }
  return Array.isArray(value) && value.every((x) => typeof x === 'string') ? value : null;
}

function readLearningStages(value: unknown): Record<string, HelpStage> | null {
  if (value === undefined) {
    return {};
  }
  if (!isObject(value) || !Object.values(value).every(isStage)) {
    return null;
  }
  return value as Record<string, HelpStage>;
}

/** Valida un archivo antes de tocar cualquier dato: formato, versión y cada repaso. */
export function parseBackup(input: unknown): ParseResult {
  let value: unknown = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input) as unknown;
    } catch {
      return { ok: false, error: 'formato-invalido' };
    }
  }
  if (!isObject(value) || value.format !== BACKUP_FORMAT || !isObject(value.settings)) {
    return { ok: false, error: 'formato-invalido' };
  }
  if (!READABLE_VERSIONS.includes(value.version)) {
    return { ok: false, error: 'version-no-soportada' };
  }
  const grades = GRADES_BY_VERSION[value.version as number] ?? [];
  if (!Array.isArray(value.reviews) || typeof value.exportedAtMs !== 'number') {
    return { ok: false, error: 'formato-invalido' };
  }
  if (!value.reviews.every((r) => isReview(r, grades, value.version as number))) {
    return { ok: false, error: 'repaso-invalido' };
  }
  const addedWords = value.version === 4 ? readAddedWords(value.addedWords) : [];
  const learningStages = value.version === 4 ? readLearningStages(value.learningStages) : {};
  if (addedWords === null || learningStages === null) {
    return { ok: false, error: 'formato-invalido' };
  }
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAtMs: value.exportedAtMs,
      settings: normalizeSettings(value.settings),
      reviews: value.reviews,
      addedWords,
      learningStages,
    },
  };
}

/** Tabla 7: el recordatorio de respaldo aparece tras 14 días. */
export const BACKUP_REMINDER_DAYS = 14;
const DAY_MS = 86_400_000;

/**
 * Tabla 7: «aviso tras 14 días sin respaldo». Cuenta desde el repaso más antiguo que todavía no
 * está en ningún respaldo: sin nada que respaldar no hay aviso, y quien empieza no lo ve el primer día.
 */
export function backupReminderDue(input: { readonly reviews: readonly Pick<Review, 'atMs'>[]; readonly lastBackupMs: number; readonly nowMs: number }): boolean {
  const pendientes = input.reviews.filter((r) => r.atMs > input.lastBackupMs).map((r) => r.atMs);
  if (pendientes.length === 0) {
    return false;
  }
  return input.nowMs - Math.min(...pendientes) > BACKUP_REMINDER_DAYS * DAY_MS;
}
