/**
 * Intento de escribir un carácter: cuenta errores y pistas a partir de los eventos del lienzo.
 * La librería de trazos solo informa «correcto» o «equivocado»; las reglas de la pista, de
 * «Deshacer» y de «Ver trazos» viven aquí para que se prueben sin el DOM.
 */
export type AttemptEvent = 'correct' | 'mistake' | 'undo' | 'showOrder' | 'hint' | 'dictionary';

export interface CharacterAttempt {
  readonly totalStrokes: number;
  /** Si la etapa se califica (lienzo en blanco o repaso; Tabla 6). */
  readonly evaluated: boolean;
  readonly strokesDone: number;
  readonly mistakes: number;
  readonly hints: number;
  readonly mistakesOnStroke: number;
  readonly orderShown: boolean;
}

/** Espec. HU-02 y §3.7: la pista aparece al tercer error del mismo trazo. */
export const HINT_AFTER_MISTAKES = 3;

export function startAttempt(totalStrokes: number, evaluated: boolean): CharacterAttempt {
  return { totalStrokes, evaluated, strokesDone: 0, mistakes: 0, hints: 0, mistakesOnStroke: 0, orderShown: false };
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
      return { ...attempt, strokesDone: attempt.strokesDone + 1, mistakesOnStroke: 0 };
    case 'mistake': {
      const onStroke = attempt.mistakesOnStroke + 1;
      // Tabla 6: cada pista mostrada cuenta una vez, aunque el trazo siga fallando.
      const hint = onStroke === HINT_AFTER_MISTAKES ? 1 : 0;
      return { ...attempt, mistakes: attempt.mistakes + 1, mistakesOnStroke: onStroke, hints: attempt.hints + hint };
    }
    case 'undo':
      // ADR-0021: deshacer retrocede un trazo, pero no borra los errores ya cometidos.
      return { ...attempt, strokesDone: Math.max(0, attempt.strokesDone - 1), mistakesOnStroke: 0 };
    case 'showOrder':
      // ADR-0021: en la etapa evaluada, ver la animación revela la respuesta y cuenta como pista.
      if (!attempt.evaluated || attempt.orderShown) {
        return attempt;
      }
      return { ...attempt, orderShown: true, hints: attempt.hints + 1 };
    case 'hint':
    case 'dictionary':
      return attempt;
  }
}

export function hintVisible(attempt: CharacterAttempt): boolean {
  return attempt.mistakesOnStroke >= HINT_AFTER_MISTAKES;
}

export function attemptResult(attempt: CharacterAttempt): { mistakes: number; hints: number; dictionaryOpened: boolean } {
  return { mistakes: attempt.mistakes, hints: attempt.hints, dictionaryOpened: false };
}
