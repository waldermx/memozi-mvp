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

export function crearAtras(_doc: Document): Atras {
  return { fijar: () => undefined, pulsar: () => false };
}

/** En el navegador, Atrás llega como `popstate`: se deja una entrada propia para poder atraparlo. */
export function conectarHistorial(_atras: Atras, _win: Window): void {
  // Esqueleto.
}
