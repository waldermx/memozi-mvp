/** Intento de escribir un carácter (esqueleto). */
export type AttemptEvent = 'correct' | 'mistake' | 'undo' | 'showOrder';
export interface CharacterAttempt {
  readonly totalStrokes: number;
  readonly evaluated: boolean;
  readonly strokesDone: number;
  readonly mistakes: number;
  readonly hints: number;
  readonly mistakesOnStroke: number;
  readonly orderShown: boolean;
}
export function startAttempt(totalStrokes: number, evaluated: boolean): CharacterAttempt {
  return { totalStrokes, evaluated, strokesDone: 0, mistakes: 0, hints: 0, mistakesOnStroke: 0, orderShown: false };
}
export function applyAttempt(attempt: CharacterAttempt, _event: AttemptEvent): CharacterAttempt {
  return attempt;
}
export function hintVisible(_attempt: CharacterAttempt): boolean {
  return false;
}
export function isComplete(_attempt: CharacterAttempt): boolean {
  return false;
}
export function attemptResult(attempt: CharacterAttempt): { mistakes: number; hints: number } {
  return { mistakes: attempt.mistakes, hints: attempt.hints };
}
