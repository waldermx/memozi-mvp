/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/require-await -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import type { ContentWord } from '../../application/ports';
import { es } from '../../i18n/es';
import { format } from '../../i18n/format';
import { boton, dialogo, tarjeta } from '../componentes';
import { h } from '../dom';
import { encadenar, type Animacion } from '../escritura/cadena';
import { ordenDeTrazos } from '../sesion';
import type { Pieza } from './contexto';

/**
 * Diálogos modales de la app (H-13 y ADR-0052). Cada uno devuelve una promesa que se resuelve al
 * cerrarse, con un botón o con Escape (ADR-0025).
 */

/** Monta un carácter animado en un contenedor (en producción, `mountAnimated` de Hanzi Writer). */
export type MontarAnimado = (container: HTMLElement, character: string, data: Pieza['data']) => Animacion;

/** Muestra un diálogo modal y espera a que se cierre (con un botón o con Escape). */
export function abrirDialogo(d: HTMLDialogElement): Promise<void> {
  throw new Error('Not implemented');
}

export interface Confirmacion {
  readonly titulo: string;
  readonly texto: string;
  readonly cancelar: string;
  readonly aceptar: string;
}

/**
 * Diálogo de confirmación (ADR-0025): el botón que no hace nada tiene el foco inicial y Escape
 * cancela. Devuelve si se aceptó.
 */
export async function confirmar(t: Confirmacion): Promise<boolean> {
  throw new Error('Not implemented');
}

/** ADR-0050: el estudiante elige la cantidad y ve el aviso antes de empezar; `null` si cancela. */
export async function pedirPalabrasExtra(disponibles: number, sugeridas: number): Promise<number | null> {
  throw new Error('Not implemented');
}

/**
 * ADR-0043: los trazos de la palabra en una ventana, con su orden; «Repetir» vuelve a animarlos.
 * `animarAlAbrir` es falso si el sistema pide reducir el movimiento.
 */
export async function ventanaTrazos(word: ContentWord, piezas: readonly Pieza[], montar: MontarAnimado, animarAlAbrir: boolean): Promise<void> {
  throw new Error('Not implemented');
}
