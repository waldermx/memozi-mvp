import { describe, expect, it } from 'vitest';
import { toneNumbered } from '../../../content/scripts/lib/pinyin';

// Convierte pinyin con tildes a sílabas con número de tono, como usa CC-CEDICT.
describe('toneNumbered', () => {
  it('convierte una sílaba con tilde en número de tono', () => {
    expect(toneNumbered('ài')).toEqual(['ai4']);
    expect(toneNumbered('mǎi')).toEqual(['mai3']);
  });

  it('separa sílabas por espacio y trata la sílaba sin tilde como neutra (5)', () => {
    expect(toneNumbered('bù kè qi')).toEqual(['bu4', 'ke4', 'qi5']);
    expect(toneNumbered('mā ma')).toEqual(['ma1', 'ma5']);
  });

  it('convierte ü y ǖ-ǜ a v, como en CC-CEDICT', () => {
    expect(toneNumbered('nǚ ér')).toEqual(['nv3', 'er2']);
    expect(toneNumbered('lǜ')).toEqual(['lv4']);
  });

  it('pasa a minúsculas y conserva el número de sílabas', () => {
    expect(toneNumbered('Běi jīng')).toEqual(['bei3', 'jing1']);
  });
});
