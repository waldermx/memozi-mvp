import { describe, expect, it } from 'vitest';
import { AGAIN_AFTER_MISTAKES, gradeFromTrace, gradeReason, type TraceOutcome } from '../../../src/domain/grading';
import { HINT_AFTER_MISTAKES } from '../../../src/domain/character-attempt';

// Regla de calificación a partir de los trazos: Tabla 6 del diseño, modificada por el ADR-0023
// (aceptado por el autor): «bien», «difícil» y «otra vez».
const trazo = (p: Partial<TraceOutcome>): TraceOutcome => ({
  kind: 'review',
  completed: true,
  errors: 0,
  maxErrorsPerChar: 0,
  hints: 0,
  dictionaryOpened: false,
  ...p,
});

describe('gradeFromTrace (Tabla 6 y ADR-0023)', () => {
  it('califica bien una palabra completada sin errores ni pistas', () => {
    expect(gradeFromTrace(trazo({}))).toBe('good');
    expect(gradeFromTrace(trazo({ kind: 'new' }))).toBe('good');
  });

  it('ADR-0023, regla 2: uno o dos errores en un carácter dan «difícil», no «otra vez»', () => {
    expect(gradeFromTrace(trazo({ errors: 1, maxErrorsPerChar: 1 }))).toBe('hard');
    expect(gradeFromTrace(trazo({ errors: 2, maxErrorsPerChar: 2 }))).toBe('hard');
    expect(gradeFromTrace(trazo({ kind: 'new', errors: 2, maxErrorsPerChar: 2 }))).toBe('hard');
  });

  it('ADR-0023, regla 2: una pista pedida da «difícil», sin importar cuántas', () => {
    expect(gradeFromTrace(trazo({ hints: 1 }))).toBe('hard');
    expect(gradeFromTrace(trazo({ hints: 4 }))).toBe('hard');
  });

  it('ADR-0023, regla 3: tres errores o más en un mismo carácter dan «otra vez»', () => {
    expect(gradeFromTrace(trazo({ errors: 3, maxErrorsPerChar: 3 }))).toBe('again');
    expect(gradeFromTrace(trazo({ errors: 5, maxErrorsPerChar: 5, hints: 1 }))).toBe('again');
  });

  it('ADR-0023, regla 3: los errores se cuentan por carácter; uno en cada uno de tres caracteres da «difícil»', () => {
    expect(gradeFromTrace(trazo({ errors: 3, maxErrorsPerChar: 1 }))).toBe('hard');
  });

  it('ADR-0023, regla 3: el umbral coincide con la pista automática', () => {
    expect(AGAIN_AFTER_MISTAKES).toBe(HINT_AFTER_MISTAKES);
  });

  it('ADR-0023, regla 4: abrir el diccionario en la etapa evaluada da «otra vez», aunque no haya errores', () => {
    expect(gradeFromTrace(trazo({ dictionaryOpened: true }))).toBe('again');
    expect(gradeFromTrace(trazo({ kind: 'new', dictionaryOpened: true }))).toBe('again');
  });

  it('no califica si el estudiante sale antes de terminar la palabra', () => {
    expect(gradeFromTrace(trazo({ completed: false, errors: 2, maxErrorsPerChar: 2, hints: 1 }))).toBeNull();
    expect(gradeFromTrace(trazo({ completed: false, dictionaryOpened: true }))).toBeNull();
  });
});

// Pedido n.º 9 y Penpot «Repaso · carácter terminado» («Sin errores · valorado como “Bien”»): al
// terminar, un mensaje dice por qué salió así. El motivo de más peso es el que se nombra.
describe('gradeReason (pedido n.º 9)', () => {
  it('sin errores ni pistas', () => {
    expect(gradeReason(trazo({}))).toEqual({ reason: 'sinErrores', errors: 0 });
  });

  it('con errores, cuántos', () => {
    expect(gradeReason(trazo({ errors: 2, maxErrorsPerChar: 2, hints: 1 }))).toEqual({ reason: 'errores', errors: 2 });
  });

  it('con una pista y sin errores', () => {
    expect(gradeReason(trazo({ hints: 1 }))).toEqual({ reason: 'pista', errors: 0 });
  });

  it('el diccionario pesa más que los errores', () => {
    expect(gradeReason(trazo({ errors: 1, maxErrorsPerChar: 1, dictionaryOpened: true }))).toEqual({ reason: 'diccionario', errors: 1 });
  });
});

// ADR-0044: pulsar «No me lo sé» es no saber la palabra, sin escribirla.
describe('«No me lo sé» (ADR-0044)', () => {
  it('califica «otra vez» aunque no haya errores ni pistas', () => {
    expect(gradeFromTrace(trazo({ gaveUp: true }))).toBe('again');
  });

  it('el motivo es «noLaSe», por encima del diccionario y de los errores', () => {
    expect(gradeReason(trazo({ gaveUp: true, errors: 2, dictionaryOpened: true })).reason).toBe('noLaSe');
  });
});
