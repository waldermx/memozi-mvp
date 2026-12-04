import type { TraceOutcome } from './grading';

/**
 * Resultado de una palabra a partir de sus caracteres. Espec. Figura 3, nota: «las palabras de
 * varios caracteres se escriben uno por uno y se califican al terminar el último». ADR-0023: los
 * errores se cuentan por carácter para calificar, y el diccionario abierto marca la palabra entera.
 */

/** Errores y pistas de un carácter en la etapa evaluada. */
export interface CharacterResult {
  readonly mistakes: number;
  readonly hints: number;
  /** ADR-0023, regla 4: se abrió el diccionario mientras se escribía este carácter. */
  readonly dictionaryOpened?: boolean;
  /** ADR-0044: se pulsó «No me lo sé» en este carácter; los siguientes no se escriben. */
  readonly gaveUp?: boolean;
}

export interface WordOutcome {
  readonly outcome: TraceOutcome;
  /** Tabla 9, Repaso: errores por carácter. Un carácter repetido suma sus posiciones. */
  readonly errorsByChar: Readonly<Record<string, number>>;
}

export function wordOutcome(kind: TraceOutcome['kind'], characters: readonly string[], results: readonly CharacterResult[]): WordOutcome {
  const errorsByChar: Record<string, number> = {};
  let errors = 0;
  let maxErrorsPerChar = 0;
  let hints = 0;
  let dictionaryOpened = false;
  results.forEach((result, index) => {
    const character = characters[index];
    if (character !== undefined) {
      errorsByChar[character] = (errorsByChar[character] ?? 0) + result.mistakes;
    }
    errors += result.mistakes;
    // ADR-0023: en 爸爸 cada posición cuenta aparte, aunque el registro sume las dos.
    maxErrorsPerChar = Math.max(maxErrorsPerChar, result.mistakes);
    hints += result.hints;
    dictionaryOpened ||= result.dictionaryOpened === true;
  });
  const gaveUp = results.some((result) => result.gaveUp === true);
  return {
    // ADR-0044: rendirse termina la palabra aunque falten caracteres.
    outcome: { kind, completed: gaveUp || results.length >= characters.length, errors, maxErrorsPerChar, hints, dictionaryOpened, ...(gaveUp ? { gaveUp } : {}) },
    errorsByChar,
  };
}
