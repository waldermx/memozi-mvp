/**
 * HU-18 y RF-16: pronunciación con la voz del sistema. ADR-0029 y RNF-05: solo voces locales; una
 * voz de red (Chrome de escritorio, «Google 普通话») mandaría la palabra a un tercero.
 */
export interface VoiceInfo {
  readonly lang: string;
  readonly localService: boolean;
}

/** Etiqueta en minúsculas y con guion (Android usa «zh_CN»). */
function tag(lang: string): string {
  return lang.replace(/_/gu, '-').toLowerCase();
}

/** Mandarín: «zh» o «cmn», sin el cantonés de Hong Kong ni «yue» (el pinyin es del mandarín). */
function isMandarin(lang: string): boolean {
  const t = tag(lang);
  return (t === 'zh' || t.startsWith('zh-') || t.startsWith('cmn')) && !t.includes('hk') && !t.includes('yue');
}

function isMainland(lang: string): boolean {
  const t = tag(lang);
  return t === 'zh-cn' || t.startsWith('zh-hans') || t.startsWith('cmn-hans') || t === 'cmn-cn';
}

export function pickChineseVoice<V extends VoiceInfo>(voices: readonly V[]): V | null {
  const local = voices.filter((v) => v.localService && isMandarin(v.lang));
  return local.find((v) => isMainland(v.lang)) ?? local[0] ?? null;
}

/** ADR-0036, regla 6: de dónde sale la pronunciación de una palabra. */
export type PronunciationSource = 'grabacion' | 'voz';

/**
 * Primero la grabación humana, después la voz local del sistema (ADR-0029), después nada. El
 * ajuste Audio (ADR-0028) apaga las dos.
 */
export function pronunciationSource(p: { readonly recording: boolean; readonly localVoice: boolean; readonly audioOn: boolean }): PronunciationSource | null {
  if (!p.audioOn) {
    return null;
  }
  if (p.recording) {
    return 'grabacion';
  }
  return p.localVoice ? 'voz' : null;
}
