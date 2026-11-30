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

  it('suma errores y pistas de todos los caracteres', () => {
    const r = wordOutcome('review', ['朋', '友'], [
      { mistakes: 0, hints: 0 },
      { mistakes: 2, hints: 1 },
    ]);
    expect(r.outcome).toEqual({ kind: 'review', completed: true, errors: 2, hints: 1 });
    expect(r.errorsByChar).toEqual({ 朋: 0, 友: 2 });
  });

  it('un carácter repetido acumula los errores de ambas posiciones', () => {
    const r = wordOutcome('new', ['爸', '爸'], [
      { mistakes: 1, hints: 0 },
      { mistakes: 1, hints: 0 },
    ]);
    expect(r.errorsByChar).toEqual({ 爸: 2 });
    expect(r.outcome.errors).toBe(2);
  });

  it('sin errores en ningún carácter, la palabra completa queda sin errores ni pistas', () => {
    const r = wordOutcome('new', ['一'], [{ mistakes: 0, hints: 0 }]);
    expect(r.outcome).toEqual({ kind: 'new', completed: true, errors: 0, hints: 0 });
  });
});
