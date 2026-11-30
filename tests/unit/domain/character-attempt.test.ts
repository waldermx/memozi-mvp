import { describe, expect, it } from 'vitest';
import { applyAttempt, attemptResult, hintVisible, isComplete, startAttempt, type AttemptEvent, type CharacterAttempt } from '../../../src/domain/character-attempt';

const run = (a: CharacterAttempt, ...events: AttemptEvent[]): CharacterAttempt => events.reduce(applyAttempt, a);

describe('intento de un carácter (HU-02, Tabla 8)', () => {
  it('un carácter sin errores termina con cero errores y cero pistas', () => {
    const a = run(startAttempt(3, true), 'correct', 'correct', 'correct');
    expect(isComplete(a)).toBe(true);
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0 });
  });

  it('HU-02: la pista aparece al tercer error del mismo trazo, no antes', () => {
    const dos = run(startAttempt(2, true), 'mistake', 'mistake');
    expect(hintVisible(dos)).toBe(false);
    const tres = applyAttempt(dos, 'mistake');
    expect(hintVisible(tres)).toBe(true);
    expect(attemptResult(tres)).toEqual({ mistakes: 3, hints: 1 });
  });

  it('HU-02: los errores de trazos distintos no se acumulan para la pista', () => {
    const a = run(startAttempt(3, true), 'mistake', 'mistake', 'correct', 'mistake');
    expect(hintVisible(a)).toBe(false);
    expect(attemptResult(a)).toEqual({ mistakes: 3, hints: 0 });
  });

  it('la pista se cuenta una vez por trazo aunque haya más errores, y se oculta al acertar', () => {
    const a = run(startAttempt(2, true), 'mistake', 'mistake', 'mistake', 'mistake');
    expect(attemptResult(a).hints).toBe(1);
    const b = applyAttempt(a, 'correct');
    expect(hintVisible(b)).toBe(false);
  });

  it('ADR-0021: ver el orden de los trazos en la etapa evaluada cuenta como una pista', () => {
    const a = run(startAttempt(2, true), 'showOrder', 'showOrder', 'correct', 'correct');
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 1 });
  });

  it('ADR-0021: en las etapas de guía y contorno ver el orden no cuenta', () => {
    const a = run(startAttempt(2, false), 'showOrder', 'correct', 'correct');
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0 });
  });

  it('Penpot «Deshacer»: retrocede un trazo sin borrar los errores', () => {
    const a = run(startAttempt(3, true), 'correct', 'mistake', 'correct', 'undo');
    expect(a.strokesDone).toBe(1);
    expect(isComplete(a)).toBe(false);
    expect(attemptResult(a)).toEqual({ mistakes: 1, hints: 0 });
  });

  it('deshacer sin trazos hechos no hace nada y reinicia la cuenta de la pista', () => {
    const a = run(startAttempt(2, true), 'mistake', 'mistake', 'undo');
    expect(a.strokesDone).toBe(0);
    expect(hintVisible(applyAttempt(a, 'mistake'))).toBe(false);
  });

  it('después de completar el carácter se ignoran los eventos', () => {
    const a = run(startAttempt(1, true), 'correct', 'mistake', 'correct', 'showOrder');
    expect(a.strokesDone).toBe(1);
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0 });
  });
});
