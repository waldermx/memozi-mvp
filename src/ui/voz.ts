import { pickChineseVoice } from '../domain/speech';

/**
 * Adaptador de la voz del sistema (HU-18, ADR-0029). Las voces llegan de forma asíncrona
 * (`voiceschanged`), así que la disponibilidad se consulta al pintar cada pantalla.
 */
export interface Voz {
  disponible(): boolean;
  decir(texto: string): void;
}

/** ADR-0029: un poco más lento que la velocidad normal, para distinguir los tonos. */
const VELOCIDAD = 0.8;

export function crearVoz(sintesis: SpeechSynthesis | undefined = 'speechSynthesis' in window ? window.speechSynthesis : undefined): Voz {
  const voz = (): SpeechSynthesisVoice | null => (sintesis === undefined ? null : pickChineseVoice(sintesis.getVoices()));
  return {
    disponible: () => voz() !== null,
    decir: (texto) => {
      const elegida = voz();
      if (sintesis === undefined || elegida === null) {
        return;
      }
      sintesis.cancel();
      const enunciado = new SpeechSynthesisUtterance(texto);
      enunciado.voice = elegida;
      enunciado.lang = elegida.lang;
      enunciado.rate = VELOCIDAD;
      sintesis.speak(enunciado);
    },
  };
}
