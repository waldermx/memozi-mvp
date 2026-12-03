/**
 * Calificación del repaso a partir de los trazos (ADR-0005, Tabla 6 del diseño, ADR-0023).
 * Función pura: no conoce FSRS ni la interfaz. El adaptador del planificador traduce
 * las cuatro notas a sus calificaciones.
 */

/** «Excelente» corresponde a Easy de FSRS. */
export type Grade = 'again' | 'hard' | 'good' | 'easy';

/**
 * ADR-0023: el umbral de «otra vez» es por carácter e independiente del de la pista
 * automática, que se cuenta por trazo.
 */
export const AGAIN_AFTER_MISTAKES = 5;

export interface TraceOutcome {
  /** review: palabra ya aprendida. new: palabra nueva (se evalúa el lienzo en blanco). */
  readonly kind: 'review' | 'new';
  /** false si el estudiante salió antes de terminar la palabra. */
  readonly completed: boolean;
  /** Trazos equivocados en la etapa evaluada, sumados sobre todos los caracteres. */
  readonly errors: number;
  /** ADR-0023: máximo de errores en una sola posición de carácter; el umbral se mide así. */
  readonly maxErrorsPerChar: number;
  /** Pistas mostradas en la etapa evaluada. */
  readonly hints: number;
  /** ADR-0023, regla 4: si se abrió el diccionario en la etapa evaluada. */
  readonly dictionaryOpened: boolean;
  /** ADR-0044: se pulsó «No me lo sé» en el repaso. */
  readonly gaveUp?: boolean;
}

export function gradeFromTrace(outcome: TraceOutcome): Grade | null {
  if (!outcome.completed) {
    return null;
  }
  // ADR-0023, reglas 3 y 4: ver la ficha o fallar cinco veces un carácter es no saber la palabra.
  // ADR-0044: «No me lo sé» también.
  if (outcome.gaveUp === true || outcome.dictionaryOpened || outcome.maxErrorsPerChar >= AGAIN_AFTER_MISTAKES) {
    return 'again';
  }
  if (outcome.hints > 0 || outcome.errors >= 3) {
    return 'hard';
  }
  return outcome.errors <= 1 ? 'easy' : 'good';
}
