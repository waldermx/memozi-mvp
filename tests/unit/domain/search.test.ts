import { describe, expect, it } from 'vitest';
import { matchesQuery } from '../../../src/domain/search';

// HU-10: la búsqueda acepta carácter, pinyin sin tonos o español, sin distinguir mayúsculas ni acentos.
const ai = { simplified: '爱', pinyin: 'ài', definition: 'amar; querer' };
const baba = { simplified: '爸爸', pinyin: 'bà ba', definition: 'papá' };
const ting = { simplified: '听', pinyin: 'tīng', definition: 'escuchar; oír' };

describe('matchesQuery', () => {
  it('encuentra por carácter', () => {
    expect(matchesQuery(baba, '爸')).toBe(true);
    expect(matchesQuery(ai, '八')).toBe(false);
  });

  it('encuentra por pinyin sin tonos y sin espacios', () => {
    expect(matchesQuery(ai, 'ai')).toBe(true);
    expect(matchesQuery(baba, 'ba ba')).toBe(true);
    expect(matchesQuery(baba, 'baba')).toBe(true);
    expect(matchesQuery(ting, 'tian')).toBe(false);
  });

  it('encuentra por español, sin distinguir mayúsculas ni acentos', () => {
    expect(matchesQuery(ting, 'escuchar')).toBe(true);
    expect(matchesQuery(baba, 'PAPA')).toBe(true);
    expect(matchesQuery(baba, 'papá')).toBe(true);
  });

  it('una consulta vacía coincide con todo', () => {
    expect(matchesQuery(ai, '   ')).toBe(true);
  });
});
