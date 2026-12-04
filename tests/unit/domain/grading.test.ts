import { describe, expect, it } from 'vitest';
import { gradeFromTrace, type TraceOutcome } from '../../../src/domain/grading';

// Regla de calificación a partir de los trazos: Tabla 6 del diseño, modificada por el ADR-0023
// (revisado el 2026-12-02, pedido n.º 36): «excelente», «bien», «difícil» y «otra vez».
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
  it.each([[0, 'easy'], [1, 'easy'], [2, 'good'], [3, 'hard'], [4, 'hard']] as const)('%i errores sin pistas dan «%s»', (errors, grade) => {
    expect(gradeFromTrace(trazo({ errors, maxErrorsPerChar: errors }))).toBe(grade);
    expect(gradeFromTrace(trazo({ kind: 'new', errors, maxErrorsPerChar: errors }))).toBe(grade);
  });

  it('una pista baja a difícil incluso con pocos errores', () => {
    expect(gradeFromTrace(trazo({ errors: 1, maxErrorsPerChar: 1, hints: 1 }))).toBe('hard');
    expect(gradeFromTrace(trazo({ errors: 2, maxErrorsPerChar: 2, hints: 1 }))).toBe('hard');
  });

  it('ADR-0023, regla 2: una pista pedida da «difícil», sin importar cuántas', () => {
    expect(gradeFromTrace(trazo({ hints: 1 }))).toBe('hard');
    expect(gradeFromTrace(trazo({ hints: 4 }))).toBe('hard');
  });

  it('ADR-0023, regla 3: cinco errores o más en un mismo carácter dan «otra vez»', () => {
    expect(gradeFromTrace(trazo({ errors: 5, maxErrorsPerChar: 5, hints: 1 }))).toBe('again');
    expect(gradeFromTrace(trazo({ kind: 'new', errors: 6, maxErrorsPerChar: 6, hints: 1 }))).toBe('again');
  });

  it('ADR-0023, regla 3: cinco errores repartidos entre dos caracteres dan «difícil»', () => {
    expect(gradeFromTrace(trazo({ errors: 5, maxErrorsPerChar: 4 }))).toBe('hard');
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

// ADR-0044: pulsar «No me lo sé» es no saber la palabra, sin escribirla.
describe('«No me lo sé» (ADR-0044)', () => {
  it('califica «otra vez» aunque no haya errores ni pistas', () => {
    expect(gradeFromTrace(trazo({ gaveUp: true }))).toBe('again');
  });
});
