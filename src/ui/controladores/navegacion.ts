/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import { es } from '../../i18n/es';
import type { Atras } from '../atras';
import { navegacion } from '../componentes';
import type { Mensajes } from '../mensajes';
import type { Tab } from '../views';

/**
 * Navegación entre pantallas (H-13 y ADR-0052): pinta una pantalla con o sin la barra inferior
 * (Figura 1) y fija lo que hace el Atrás del sistema (ADR-0033).
 */

/** Los cuatro destinos de la barra inferior (Figura 1). */
export interface Destinos {
  readonly inicio: () => void;
  readonly diccionario: () => void;
  readonly avances: () => void;
  readonly cuenta: () => void;
}

export interface Pantalla {
  /** Pedido n.º 27: cada pantalla nueva empieza arriba, con su barra a la vista. */
  readonly pintar: (...nodes: HTMLElement[]) => void;
  /**
   * Pinta una pantalla con la barra inferior si tiene pestaña. ADR-0033: Atrás hace lo que `volver`;
   * sin él, una pestaña vuelve a Inicio, y desde Inicio (o una pantalla sin pestaña) se sale de la app.
   */
  readonly mostrar: (content: HTMLElement, tab: Tab | null, volver?: () => void) => void;
}

export function crearPantalla(p: {
  readonly root: HTMLElement;
  /** `<html>`, donde `data-vista` distingue la app de la sesión (styles.css). */
  readonly raiz: HTMLElement;
  readonly atras: Pick<Atras, 'fijar'>;
  readonly mensajes: Pick<Mensajes, 'mostrar' | 'apartarDe'>;
  readonly destinos: Destinos;
  /** Sube al principio de la página (en producción, `window.scrollTo(0, 0)`). */
  readonly subir: () => void;
}): Pantalla {
  throw new Error('Not implemented');
}
