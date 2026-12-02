import { HINT_AFTER_MISTAKES } from './character-attempt';

/**
 * Calificación del repaso a partir de los trazos (ADR-0005, Tabla 6 del diseño, ADR-0023).
 * Función pura: no conoce FSRS ni la interfaz. El adaptador del planificador traduce
 * «otra vez», «difícil» y «bien» a sus calificaciones.
 */

/** ADR-0023: tres calificaciones; «fácil» sigue sin usarse. */
export type Grade = 'again' | 'hard' | 'good';

/**
 * ADR-0023, regla 3: con tres errores en un mismo carácter, la palabra no se recordaba. Coincide
 * con la pista automática (HU-02): si el estudiante llegó a necesitarla, no la sabía.
 */
export const AGAIN_AFTER_MISTAKES = HINT_AFTER_MISTAKES;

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
  // ADR-0023, reglas 3 y 4: ver la ficha o fallar tres veces un carácter es no saber la palabra.
  // ADR-0044: «No me lo sé» también.
  if (outcome.gaveUp === true || outcome.dictionaryOpened || outcome.maxErrorsPerChar >= AGAIN_AFTER_MISTAKES) {
    return 'again';
  }
  // ADR-0023, regla 2: un error suelto o una pista pedida bajan a «difícil», pero la tarjeta avanza.
  return outcome.errors === 0 && outcome.hints === 0 ? 'good' : 'hard';
}

export type GradeReason = 'sinErrores' | 'errores' | 'pista' | 'diccionario' | 'noLaSe';

/**
 * Pedido n.º 9: el motivo de la calificación que se nombra en el mensaje al terminar. Se nombra el
 * de más peso en la regla del ADR-0023: «No me lo sé» (ADR-0044), el diccionario, después los errores
 * y al final la pista.
 */
export function gradeReason(outcome: TraceOutcome): { reason: GradeReason; errors: number } {
  const reason: GradeReason = outcome.gaveUp === true ? 'noLaSe' : outcome.dictionaryOpened ? 'diccionario' : outcome.errors > 0 ? 'errores' : outcome.hints > 0 ? 'pista' : 'sinErrores';
  return { reason, errors: outcome.errors };
}
