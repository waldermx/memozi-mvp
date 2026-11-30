import { describe, expect, it } from 'vitest';
import { matchesQuery, searchRank } from '../../../src/domain/search';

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

// ADR-0032: la ü como en los teclados de pinyin; el español por inicio de palabra; relevancia.
const lv = { simplified: '绿', pinyin: 'lǜ', definition: 'verde' };
const nver = { simplified: '女儿', pinyin: 'nǚ ér', definition: 'hija' };
const este = { simplified: '这', pinyin: 'zhè', definition: 'este; esta' };
const cha = { simplified: '茶', pinyin: 'chá', definition: 'té' };

describe('búsqueda con ü (ADR-0032)', () => {
  it('acepta la ü escrita como v, como u: o como u', () => {
    for (const q of ['lv', 'lu:', 'lü', 'lu', 'LV4']) {
      expect(matchesQuery(lv, q)).toBe(true);
    }
    expect(matchesQuery(nver, 'nver')).toBe(true);
  });

  it('la v solo cambia el pinyin: «verde» sigue encontrándose en español', () => {
    expect(matchesQuery(lv, 'verde')).toBe(true);
  });
});

describe('español por inicio de palabra (ADR-0032)', () => {
  it('encuentra el inicio de una palabra de la definición', () => {
    expect(matchesQuery(ting, 'escuch')).toBe(true);
    expect(matchesQuery(ting, 'oir')).toBe(true);
  });

  // ADR-0032, alternativa descartada: la subcadena. «te» no debe encontrar «este».
  it('no encuentra la consulta en medio de una palabra', () => {
    expect(matchesQuery(este, 'te')).toBe(false);
    expect(matchesQuery(cha, 'te')).toBe(true);
  });
});

describe('relevancia (ADR-0032)', () => {
  it('ordena: exacto, pinyin que empieza igual, palabra completa de la definición, resto', () => {
    const ba = { simplified: '八', pinyin: 'bā', definition: 'ocho' };
    const bai = { simplified: '白', pinyin: 'bái', definition: 'blanco' };
    const bushi = { simplified: '不是', pinyin: 'bú shì', definition: 'no ser; ba' };
    const lista = [bushi, bai, baba, ba].sort((x, y) => searchRank(x, 'ba') - searchRank(y, 'ba'));
    expect(lista.map((w) => w.simplified)).toEqual(['八', '白', '爸爸', '不是']);
  });

  it('el carácter exacto va primero', () => {
    expect(searchRank(ai, '爱')).toBeLessThan(searchRank(baba, '爸'));
  });
});
