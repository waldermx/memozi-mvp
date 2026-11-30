import type { TraceOutcome } from './grading';

/**
 * Resultado de una palabra a partir de sus caracteres. Espec. Figura 3, nota: «las palabras de
 * varios caracteres se escriben uno por uno y se califican al terminar el último». HU-04: si
 * hubo un error o una pista en cualquiera de ellos, la palabra entera es «otra vez» (Tabla 6).
 */

/** Errores y pistas de un carácter en la etapa evaluada. */
export interface CharacterResult {
  readonly mistakes: number;
  readonly hints: number;
  readonly dictionaryOpened?: boolean;
}

export interface WordOutcome {
  readonly outcome: TraceOutcome;
  /** Tabla 9, Repaso: errores por carácter. Un carácter repetido suma sus posiciones. */
  readonly errorsByChar: Readonly<Record<string, number>>;
}

export function wordOutcome(kind: TraceOutcome['kind'], characters: readonly string[], results: readonly CharacterResult[]): WordOutcome {
  const errorsByChar: Record<string, number> = {};
  let errors = 0;
  let hints = 0;
  results.forEach((result, index) => {
    const character = characters[index];
    if (character !== undefined) {
      errorsByChar[character] = (errorsByChar[character] ?? 0) + result.mistakes;
    }
    errors += result.mistakes;
    hints += result.hints;
  });
  return {
    outcome: { kind, completed: results.length >= characters.length, errors, maxErrorsPerChar: errors, hints, dictionaryOpened: false },
    errorsByChar,
  };
}
