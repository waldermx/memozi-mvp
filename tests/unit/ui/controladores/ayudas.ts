import { vi } from 'vitest';
import type { CharacterStrokes, ContentWord } from '../../../../src/application/ports';
import type { Animacion } from '../../../../src/ui/escritura/cadena';

/**
 * Ayudas de las pruebas de los controladores de la interfaz (H-13 y ADR-0052). jsdom no implementa
 * `HTMLDialogElement.showModal` ni `close`, ni `window.matchMedia`.
 */
export function prepararDom(): void {
  const proto = HTMLDialogElement.prototype as unknown as { showModal: () => void; close: () => void };
  proto.showModal = function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  proto.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) {
      return;
    }
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-vista');
  document.documentElement.removeAttribute('data-movimiento');
}

/** El diálogo abierto, o un error si no hay ninguno. */
export function dialogoAbierto(): HTMLDialogElement {
  const d = document.querySelector<HTMLDialogElement>('dialog[open]');
  if (d === null) {
    throw new Error('No open dialog');
  }
  return d;
}

/** El botón con este texto dentro de `raiz`, o un error. */
export function botonCon(raiz: ParentNode, texto: string): HTMLButtonElement {
  const b = [...raiz.querySelectorAll('button')].find((x) => x.textContent.trim() === texto || x.getAttribute('aria-label') === texto);
  if (b === undefined) {
    throw new Error(`Missing button ${texto}`);
  }
  return b;
}

/** Deja correr las promesas pendientes (los controladores encadenan varias). */
export async function esperarPromesas(veces = 20): Promise<void> {
  for (let i = 0; i < veces; i++) {
    await Promise.resolve();
  }
  await new Promise((listo) => setTimeout(listo, 0));
}

export const TRAZOS: CharacterStrokes = { strokes: ['M 0 0 L 10 10'], medians: [[[0, 0], [10, 10]]] };

export function palabra(id: string, extra: Partial<ContentWord> = {}): ContentWord {
  return { id, number: 1, level: 1, lesson: 1, simplified: id, pinyin: 'pīn', characters: Array.from(id), definition: 'significado', ...extra };
}

/** Animación falsa que registra lo que se le pide. */
export function montarFalso(): { montar: (c: HTMLElement, character: string) => Animacion; montados: string[]; animados: string[] } {
  const montados: string[] = [];
  const animados: string[] = [];
  return {
    montados,
    animados,
    montar: vi.fn((_c: HTMLElement, character: string): Animacion => {
      montados.push(character);
      return { ocultar: () => undefined, animar: (listo) => { animados.push(character); listo(); } };
    }),
  };
}
