/**
 * Botón Atrás del sistema (pedido n.º 12 y HU-13). En Android, Atrás cerraba la app a media sesión sin
 * pedir confirmación, porque la app no usa el historial. Aquí Atrás hace lo mismo que el botón
 * «Volver» o la X de la pantalla, cierra el diálogo abierto y solo sale de la app desde Inicio (ADR-0033).
 */
export interface Atras {
  /** Lo que hace Atrás en la pantalla actual; `null` significa salir de la app. */
  fijar(accion: (() => void) | null): void;
  /** Atrás del sistema. Devuelve `false` si toca salir de la app. */
  pulsar(): boolean;
}

export function crearAtras(doc: Document): Atras {
  let accion: (() => void) | null = null;
  return {
    fijar: (nueva) => { accion = nueva; },
    pulsar: () => {
      // Un diálogo abierto se cierra como con Escape: las confirmaciones lo toman como «no».
      const abierto = doc.querySelector<HTMLDialogElement>('dialog[open]');
      if (abierto !== null) {
        abierto.close();
        return true;
      }
      if (accion === null) {
        return false;
      }
      accion();
      return true;
    },
  };
}

const ENTRADA = { memozi: 'atras' } as const;

/**
 * En el navegador (la PWA instalada en Android), Atrás llega como `popstate`. Se deja una entrada
 * propia en el historial; al atrapar Atrás se repone, y desde Inicio se deja ir al historial anterior.
 * La entrada se apila después del primer toque o tecla: Chrome y Firefox se saltan al volver las
 * entradas con las que el usuario no interactuó, y sin ese toque Atrás saldría de la app.
 */
export function conectarHistorial(atras: Atras, win: Window): void {
  const apilar = (): void => { win.history.pushState(ENTRADA, ''); };
  let apilada = false;
  const alInteractuar = (): void => {
    if (!apilada) {
      apilada = true;
      apilar();
    }
  };
  win.addEventListener('pointerdown', alInteractuar, { capture: true, once: true });
  win.addEventListener('keydown', alInteractuar, { capture: true, once: true });
  win.addEventListener('popstate', () => {
    if (atras.pulsar()) {
      apilar();
    } else {
      win.history.back();
    }
  });
}
