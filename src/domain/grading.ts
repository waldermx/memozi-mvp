/**
 * Calificación del repaso a partir de los trazos (ADR-0005, Tabla 6 del diseño).
 * Función pura: no conoce FSRS ni la interfaz. El adaptador del planificador
 * traduce «otra vez» y «bien» a sus calificaciones.
 */

export type Grade = 'again' | 'hard' | 'good';

export const AGAIN_AFTER_MISTAKES = 3;

export interface TraceOutcome {
  /** review: palabra ya aprendida. new: palabra nueva (se evalúa el lienzo en blanco). */
  readonly kind: 'review' | 'new';
  /** false si el estudiante salió antes de terminar la palabra. */
  readonly completed: boolean;
  /** Trazos equivocados en la etapa evaluada, sumados sobre todos los caracteres. */
  readonly errors: number;
  /** Máximo de errores en una sola posición de carácter. */
  readonly maxErrorsPerChar: number;
  /** Pistas mostradas en la etapa evaluada. */
  readonly hints: number;
  /** Si se abrió el diccionario en la etapa evaluada. */
  readonly dictionaryOpened: boolean;
}

export function gradeFromTrace(outcome: TraceOutcome): Grade | null {
  if (!outcome.completed) {
    return null;
  }
  return outcome.errors === 0 && outcome.hints === 0 ? 'good' : 'again';
}
