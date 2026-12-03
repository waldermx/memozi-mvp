/**
 * Intento de escribir un carácter: cuenta errores y pistas a partir de los eventos del lienzo.
 * La librería de trazos solo informa «correcto» o «equivocado»; las reglas de la pista y del
 * diccionario viven aquí para que se prueben sin el DOM (ADR-0023 y ADR-0025).
 */
export type AttemptEvent = 'correct' | 'mistake' | 'hint' | 'dictionary';

export interface CharacterAttempt {
  readonly totalStrokes: number;
  /** Si la etapa se califica (lienzo en blanco o repaso; Tabla 6). */
  readonly evaluated: boolean;
  readonly strokesDone: number;
  readonly mistakes: number;
  readonly hints: number;
  readonly mistakesOnStroke: number;
  /** ADR-0025: el estudiante pidió la pista del trazo en curso. */
  readonly hintRequested: boolean;
  /** ADR-0023, regla 4: se abrió el diccionario en la etapa evaluada. */
  readonly dictionaryOpened: boolean;
}

/** Espec. HU-02 y Tabla 6 (§3.4): la pista aparece al tercer error del mismo trazo. */
export const HINT_AFTER_MISTAKES = 3;

export function startAttempt(totalStrokes: number, evaluated: boolean): CharacterAttempt {
  return { totalStrokes, evaluated, strokesDone: 0, mistakes: 0, hints: 0, mistakesOnStroke: 0, hintRequested: false, dictionaryOpened: false };
}

export function isComplete(attempt: CharacterAttempt): boolean {
  return attempt.strokesDone >= attempt.totalStrokes;
}

export function applyAttempt(attempt: CharacterAttempt, event: AttemptEvent): CharacterAttempt {
  if (isComplete(attempt)) {
    return attempt;
  }
  switch (event) {
    case 'correct':
      return { ...attempt, strokesDone: attempt.strokesDone + 1, mistakesOnStroke: 0, hintRequested: false };
    case 'mistake': {
      const onStroke = attempt.mistakesOnStroke + 1;
      // Tabla 6: la pista automática cuenta una vez, aunque el trazo siga fallando.
      const hint = onStroke === HINT_AFTER_MISTAKES && !attempt.hintRequested ? 1 : 0;
      return { ...attempt, mistakes: attempt.mistakes + 1, mistakesOnStroke: onStroke, hints: attempt.hints + hint };
    }
    case 'hint': {
      // ADR-0025: la pista pedida muestra el siguiente trazo. Solo cuenta en la etapa evaluada, una
      // vez por trazo; ADR-0023: da «difícil» sin importar cuántas se pidan.
      const counts = attempt.evaluated && !attempt.hintRequested && !hintVisible(attempt);
      return { ...attempt, hintRequested: true, hints: attempt.hints + (counts ? 1 : 0) };
    }
    case 'dictionary':
      // ADR-0023, regla 4: en la guía y el contorno no se califica, así que no cuenta.
      return attempt.evaluated ? { ...attempt, dictionaryOpened: true } : attempt;
  }
}

/** HU-02 y ADR-0025: la pista está a la vista por tres errores en el trazo o porque se pidió. */
export function hintVisible(attempt: CharacterAttempt): boolean {
  return attempt.hintRequested || attempt.mistakesOnStroke >= HINT_AFTER_MISTAKES;
}

export function attemptResult(attempt: CharacterAttempt): { mistakes: number; hints: number; dictionaryOpened: boolean } {
  return { mistakes: attempt.mistakes, hints: attempt.hints, dictionaryOpened: attempt.dictionaryOpened };
}
