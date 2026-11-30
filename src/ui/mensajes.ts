import { h } from './dom';

/**
 * ADR-0022: una sola región `role="status"` creada una vez, fija abajo al centro. Los avisos
 * transitorios solo cambian su texto, así que el diseño no se mueve y el lector de pantalla
 * anuncia el mensaje sin repetirlo.
 */
export interface Mensajes {
  /** Pone el texto del mensaje; `null` lo retira. Con `duracionMs`, se retira solo. */
  readonly mostrar: (texto: string | null, duracionMs?: number) => void;
}

export function montarMensajes(raiz: HTMLElement = document.body): Mensajes {
  const region = h('div', { class: 'mz-mensajes', role: 'status' });
  raiz.append(region);
  let actual: string | null = null;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limpiar = (): void => {
    if (temporizador !== undefined) {
      clearTimeout(temporizador);
      temporizador = undefined;
    }
  };
  return {
    mostrar: (texto, duracionMs) => {
      // RNF-04: repetir el mismo texto lo anunciaría otra vez sin motivo.
      if (texto === actual) {
        return;
      }
      limpiar();
      actual = texto;
      region.textContent = texto ?? '';
      if (texto !== null && duracionMs !== undefined) {
        temporizador = setTimeout(() => {
          actual = null;
          region.textContent = '';
        }, duracionMs);
      }
    },
  };
}
