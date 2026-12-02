import { describe, expect, it } from 'vitest';
import { wordOutcome } from '../../../src/domain/word-outcome';

// Tabla 6 y nota de la Figura 3: las palabras de varios caracteres se escriben uno por
// uno y se califican al terminar el último. HU-04: «Las palabras de varios caracteres
// se escriben uno por uno, con la palabra como referencia».
describe('wordOutcome (Tabla 14: palabras de varios caracteres)', () => {
  it('no está completa hasta escribir el último carácter', () => {
    const r = wordOutcome('review', ['朋', '友'], [{ mistakes: 0, hints: 0 }]);
    expect(r.outcome.completed).toBe(false);
  });

  it('suma errores y pistas de todos los caracteres y guarda el máximo por carácter (ADR-0023)', () => {
    const r = wordOutcome('review', ['朋', '友'], [
      { mistakes: 1, hints: 0 },
      { mistakes: 2, hints: 1 },
    ]);
    expect(r.outcome).toEqual({ kind: 'review', completed: true, errors: 3, maxErrorsPerChar: 2, hints: 1, dictionaryOpened: false });
    expect(r.errorsByChar).toEqual({ 朋: 1, 友: 2 });
  });

  it('ADR-0023: un carácter repetido suma sus errores en el registro, pero cada posición cuenta aparte para calificar', () => {
    const r = wordOutcome('new', ['爸', '爸'], [
      { mistakes: 2, hints: 0 },
      { mistakes: 2, hints: 0 },
    ]);
    expect(r.errorsByChar).toEqual({ 爸: 4 });
    expect(r.outcome.errors).toBe(4);
    expect(r.outcome.maxErrorsPerChar).toBe(2);
  });

  it('ADR-0023: abrir el diccionario en cualquier carácter marca la palabra entera', () => {
    const r = wordOutcome('review', ['朋', '友'], [
      { mistakes: 0, hints: 0 },
      { mistakes: 0, hints: 0, dictionaryOpened: true },
    ]);
    expect(r.outcome.dictionaryOpened).toBe(true);
  });

  it('sin errores en ningún carácter, la palabra completa queda sin errores ni pistas', () => {
    const r = wordOutcome('new', ['一'], [{ mistakes: 0, hints: 0 }]);
    expect(r.outcome).toEqual({ kind: 'new', completed: true, errors: 0, maxErrorsPerChar: 0, hints: 0, dictionaryOpened: false });
  });
});

// ADR-0044: «No me lo sé» en el primer carácter de 爸爸 termina la palabra sin escribir el segundo.
describe('wordOutcome con «No me lo sé» (ADR-0044)', () => {
  it('la palabra queda terminada y marcada aunque falten caracteres', () => {
    const { outcome } = wordOutcome('review', ['爸', '爸'], [{ mistakes: 0, hints: 0, gaveUp: true }]);
    expect(outcome.completed).toBe(true);
    expect(outcome.gaveUp).toBe(true);
  });
});
