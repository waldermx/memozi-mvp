import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, newWordsPerSession } from '../../../src/domain/settings';

// RF-13 y HU-11: tres ritmos; el ritmo fija el número de palabras nuevas por sesión.
describe('ajustes', () => {
  it('el ritmo estándar es el predeterminado', () => {
    expect(DEFAULT_SETTINGS.pace).toBe('estandar');
    expect(newWordsPerSession(DEFAULT_SETTINGS.pace)).toBe(10);
  });

  it('el ritmo relajado trae menos palabras nuevas y el intensivo más', () => {
    expect(newWordsPerSession('relajado')).toBeLessThan(newWordsPerSession('estandar'));
    expect(newWordsPerSession('intensivo')).toBeGreaterThan(newWordsPerSession('estandar'));
  });
});
