import { describe, expect, it } from 'vitest';
import { pickChineseVoice, pronunciationSource } from '../../../src/domain/speech';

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

// ADR-0036, regla 6 (revisa la regla 1 del ADR-0029): primero la grabación, después la voz local
// del sistema, después nada. El ajuste Audio (ADR-0028) apaga las dos.
describe('fuente de la pronunciación (ADR-0036)', () => {
  it('con grabación, usa la grabación aunque haya voz', () => {
    expect(pronunciationSource({ recording: true, localVoice: true, audioOn: true })).toBe('grabacion');
    expect(pronunciationSource({ recording: true, localVoice: false, audioOn: true })).toBe('grabacion');
  });

  it('sin grabación, usa la voz local; sin ninguna de las dos, no hay botón', () => {
    expect(pronunciationSource({ recording: false, localVoice: true, audioOn: true })).toBe('voz');
    expect(pronunciationSource({ recording: false, localVoice: false, audioOn: true })).toBeNull();
  });

  it('con el ajuste Audio apagado, no hay pronunciación', () => {
    expect(pronunciationSource({ recording: true, localVoice: true, audioOn: false })).toBeNull();
  });
});
