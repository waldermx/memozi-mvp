import { describe, expect, it } from 'vitest';
import { format, plural } from '../../../src/i18n/format';

describe('formato de los textos (RNF-10)', () => {
  it('sustituye los marcadores y deja los que faltan', () => {
    expect(format('{a} y {b}', { a: 1 })).toBe('1 y {b}');
  });

  it('Penpot muestra cifras con su etiqueta: singular solo con 1', () => {
    const forma = { uno: 'repaso pendiente', varios: 'repasos pendientes' };
    expect(plural(1, forma)).toBe('1 repaso pendiente');
    expect(plural(0, forma)).toBe('0 repasos pendientes');
    expect(plural(12, forma)).toBe('12 repasos pendientes');
  });
});
