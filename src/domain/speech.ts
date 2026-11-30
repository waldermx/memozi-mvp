/** Esqueleto (sprint 5, rojo): HU-18 y ADR-0029. */
export interface VoiceInfo {
  readonly lang: string;
  readonly localService: boolean;
}

export function pickChineseVoice<V extends VoiceInfo>(_voices: readonly V[]): V | null {
  return null;
}
