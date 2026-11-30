import { describe, expect, it } from 'vitest';
import { applyAttempt, attemptResult, hintVisible, isComplete, startAttempt, type AttemptEvent, type CharacterAttempt } from '../../../src/domain/character-attempt';

const run = (a: CharacterAttempt, ...events: AttemptEvent[]): CharacterAttempt => events.reduce(applyAttempt, a);

describe('intento de un carácter (HU-02, Tabla 6, ADR-0023 y ADR-0025)', () => {
  it('un carácter sin errores termina con cero errores, cero pistas y sin diccionario', () => {
    const a = run(startAttempt(3, true), 'correct', 'correct', 'correct');
    expect(isComplete(a)).toBe(true);
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0, dictionaryOpened: false });
  });

  it('HU-02: la pista aparece al tercer error del mismo trazo, no antes', () => {
    const dos = run(startAttempt(2, true), 'mistake', 'mistake');
    expect(hintVisible(dos)).toBe(false);
    const tres = applyAttempt(dos, 'mistake');
    expect(hintVisible(tres)).toBe(true);
    expect(attemptResult(tres)).toMatchObject({ mistakes: 3, hints: 1 });
  });

  it('HU-02: los errores de trazos distintos no se acumulan para la pista', () => {
    const a = run(startAttempt(3, true), 'mistake', 'mistake', 'correct', 'mistake');
    expect(hintVisible(a)).toBe(false);
    expect(attemptResult(a)).toMatchObject({ mistakes: 3, hints: 0 });
  });

  it('la pista automática se cuenta una vez por trazo aunque haya más errores, y se oculta al acertar', () => {
    const a = run(startAttempt(2, true), 'mistake', 'mistake', 'mistake', 'mistake');
    expect(attemptResult(a).hints).toBe(1);
    expect(hintVisible(applyAttempt(a, 'correct'))).toBe(false);
  });

  it('ADR-0025: pedir la pista muestra el siguiente trazo y cuenta en la etapa evaluada', () => {
    const a = applyAttempt(startAttempt(2, true), 'hint');
    expect(hintVisible(a)).toBe(true);
    expect(attemptResult(a).hints).toBe(1);
    // La pista se retira con el siguiente acierto.
    expect(hintVisible(applyAttempt(a, 'correct'))).toBe(false);
  });

  it('ADR-0025: pedir la pista dos veces en el mismo trazo cuenta una sola', () => {
    const a = run(startAttempt(2, true), 'hint', 'hint', 'correct', 'hint');
    expect(attemptResult(a).hints).toBe(2);
  });

  it('ADR-0025: en el contorno la pista se muestra pero no cuenta', () => {
    const a = applyAttempt(startAttempt(2, false), 'hint');
    expect(hintVisible(a)).toBe(true);
    expect(attemptResult(a).hints).toBe(0);
  });

  it('ADR-0023, regla 4: abrir el diccionario en la etapa evaluada marca el carácter', () => {
    const a = run(startAttempt(2, true), 'dictionary', 'correct', 'correct');
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0, dictionaryOpened: true });
  });

  it('ADR-0023, regla 4: en la guía y el contorno el diccionario no cuenta', () => {
    const a = run(startAttempt(2, false), 'dictionary', 'correct', 'correct');
    expect(attemptResult(a).dictionaryOpened).toBe(false);
  });

  it('después de completar el carácter se ignoran los eventos', () => {
    const a = run(startAttempt(1, true), 'correct', 'mistake', 'hint', 'dictionary');
    expect(a.strokesDone).toBe(1);
    expect(attemptResult(a)).toEqual({ mistakes: 0, hints: 0, dictionaryOpened: false });
  });
});
