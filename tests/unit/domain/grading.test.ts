import { describe, expect, it } from 'vitest';
import { gradeFromTrace } from '../../../src/domain/grading';

// Regla de calificación a partir de los trazos (Tabla 6 del diseño, ADR-0005).
describe('gradeFromTrace', () => {
  it('califica bien una palabra de repaso completada sin errores ni pistas', () => {
    expect(gradeFromTrace({ kind: 'review', completed: true, errors: 0, hints: 0 })).toBe('good');
  });

  it('califica otra vez si hubo al menos un trazo equivocado, aunque la palabra se completara', () => {
    expect(gradeFromTrace({ kind: 'review', completed: true, errors: 1, hints: 0 })).toBe('again');
  });

  it('califica otra vez si se mostró una pista', () => {
    expect(gradeFromTrace({ kind: 'review', completed: true, errors: 3, hints: 1 })).toBe('again');
  });

  it('califica bien una palabra nueva cuando el lienzo en blanco se completó sin errores', () => {
    expect(gradeFromTrace({ kind: 'new', completed: true, errors: 0, hints: 0 })).toBe('good');
  });

  it('califica otra vez una palabra nueva con errores en el lienzo en blanco', () => {
    expect(gradeFromTrace({ kind: 'new', completed: true, errors: 2, hints: 0 })).toBe('again');
  });

  it('no califica si el estudiante sale antes de terminar la palabra', () => {
    expect(gradeFromTrace({ kind: 'review', completed: false, errors: 2, hints: 1 })).toBeNull();
  });
});
