import { icono } from './componentes';
import { h } from './dom';

/** Hueco mínimo entre el mensaje y la orilla de la pantalla o el elemento que no debe tapar (px). */
const SEPARACION = 16;

/**
 * ADR-0022: una sola región `role="status"` creada una vez, fija abajo al centro. Los avisos
 * transitorios solo cambian su texto, así que el diseño no se mueve y el lector de pantalla
 * anuncia el mensaje sin repetirlo.
 */
export interface Mensajes {
  /** Pone el texto del mensaje; `null` lo retira. */
  readonly mostrar: (texto: string | null, opciones?: OpcionesMensaje) => void;
  /** Sube los mensajes por encima de este elemento mientras dure la pantalla; `null` quita la reserva. */
  readonly apartarDe: (elemento: HTMLElement | null) => void;
}

export interface OpcionesMensaje {
  /** Con duración, la confirmación se retira sola. */
  readonly duracionMs?: number;
  /** Aviso de error (HU-02): ámbar con ícono y sin duración (WCAG 2.2.1). */
  readonly aviso?: boolean;
}

export function montarMensajes(raiz: HTMLElement = document.body): Mensajes {
  // El ícono y el texto se crean una vez; cada mensaje solo cambia el texto y el tono.
  const linea = h('span', { class: 'mz-mensajes__texto' });
  const region = h('div', { class: 'mz-mensajes', role: 'status', 'data-tono': 'info' }, icono('alert'), linea);
  raiz.append(region);
  const html = document.documentElement;
  let actual: string | null = null;
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  let objetivo: HTMLElement | null = null;
  let hueco = '';

  /**
   * Si el elemento está a la vista, el mensaje se queda arriba de él; si queda bajo el pliegue
   * (pantallas cortas o con scroll), baja al borde: no hay nada que tapar.
   */
  const colocar = (): void => {
    if (objetivo === null) {
      return;
    }
    const caja = objetivo.getBoundingClientRect();
    const distancia = caja.top >= window.innerHeight ? SEPARACION : Math.max(SEPARACION, Math.round(window.innerHeight - caja.top) + SEPARACION);
    const valor = `${distancia}px`;
    if (valor !== hueco) {
      hueco = valor;
      html.style.setProperty('--mz-mensajes-abajo', valor);
    }
  };
  const escuchar = (quitar: boolean): void => {
    const accion = quitar ? 'removeEventListener' : 'addEventListener';
    window[accion]('resize', colocar);
    window[accion]('scroll', colocar, { passive: true });
  };

  return {
    mostrar: (texto, { duracionMs, aviso = false } = {}) => {
      // RNF-04: repetir el mismo texto lo anunciaría otra vez sin motivo.
      if (texto === actual) {
        return;
      }
      if (temporizador !== undefined) {
        clearTimeout(temporizador);
        temporizador = undefined;
      }
      actual = texto;
      linea.textContent = texto ?? '';
      if (texto === null) {
        return;
      }
      region.dataset['tono'] = aviso ? 'aviso' : 'info';
      // Se mide al aparecer: la pantalla ya está pintada y el elemento donde va el mensaje, colocado.
      colocar();
      // WCAG 2.2.1: un aviso de error no caduca; se retira con la siguiente acción o pantalla.
      if (duracionMs !== undefined && !aviso) {
        temporizador = setTimeout(() => {
          actual = null;
          linea.textContent = '';
        }, duracionMs);
      }
    },
    apartarDe: (elemento) => {
      if (objetivo === elemento) {
        return;
      }
      objetivo = elemento;
      if (elemento === null) {
        escuchar(true);
        hueco = '';
        html.style.removeProperty('--mz-mensajes-abajo');
        return;
      }
      escuchar(false);
      hueco = '';
      colocar();
    },
  };
}
