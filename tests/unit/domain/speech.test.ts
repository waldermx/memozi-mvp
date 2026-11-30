import { describe, expect, it } from 'vitest';
import { pickChineseVoice } from '../../../src/domain/speech';

// HU-18 y RF-16: botón de audio solo si el dispositivo tiene una voz en chino. ADR-0029 y RNF-05:
// solo voces locales, para que ninguna palabra salga a un servicio de terceros.
const voz = (lang: string, localService: boolean, name = lang) => ({ lang, localService, name });

describe('voz en chino (HU-18, ADR-0029)', () => {
  it('elige la voz local de chino mandarín de China continental', () => {
    expect(pickChineseVoice([voz('es-MX', true), voz('zh-TW', true), voz('zh-CN', true)])?.lang).toBe('zh-CN');
  });

  it('acepta las etiquetas de Android con guion bajo y la forma cmn-Hans-CN', () => {
    expect(pickChineseVoice([voz('zh_CN', true)])?.lang).toBe('zh_CN');
    expect(pickChineseVoice([voz('cmn-Hans-CN', true)])?.lang).toBe('cmn-Hans-CN');
  });

  it('sin voz de China continental, usa otra variante de mandarín', () => {
    expect(pickChineseVoice([voz('en-US', true), voz('zh-TW', true)])?.lang).toBe('zh-TW');
  });

  // ADR-0029, alternativa descartada: usar las voces de red (Chrome de escritorio, «Google 普通话»).
  it('nunca usa una voz de red, aunque sea la única en chino (RNF-05)', () => {
    expect(pickChineseVoice([voz('zh-CN', false, 'Google 普通话')])).toBeNull();
  });

  it('no usa el cantonés, porque el pinyin es del mandarín', () => {
    expect(pickChineseVoice([voz('zh-HK', true), voz('yue-Hant-HK', true)])).toBeNull();
  });

  it('sin voces, no hay botón', () => {
    expect(pickChineseVoice([])).toBeNull();
  });
});
