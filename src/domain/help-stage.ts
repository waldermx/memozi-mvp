import type { Grade } from './grading';
import type { QueueItem } from './queue';

/** RF-04 y HU-02: la ayuda se retira por etapas. */
export type HelpStage = 'guia' | 'contorno' | 'lienzo';

const ORDER: readonly HelpStage[] = ['guia', 'contorno', 'lienzo'];

/**
 * ADR-0018; Tabla 9, Tarjeta: la etapa de ayuda se deriva de los repasos, como el resto de la
 * tarjeta. Sin repasos, la palabra se copia desde la guía. Si ya se intentó pero nunca se escribió
 * bien de memoria («otra vez» en todos los repasos), se retoma en el contorno: repetir la copia
 * completa no aporta y el lienzo en blanco solo, sin haberlo logrado nunca, desanima. Con un
 * acierto de memoria, se practica siempre en el lienzo en blanco, como pide el repaso (§3.4).
 */
export function helpStageOf(reviews: readonly { readonly grade: Grade }[]): HelpStage {
  if (reviews.length === 0) {
    return 'guia';
  }
  return reviews.some((r) => r.grade === 'good') ? 'lienzo' : 'contorno';
}

/** Etapas que se recorren en un intento: desde la de la tarjeta hasta el lienzo en blanco. */
export function stagesFrom(stage: HelpStage): HelpStage[] {
  return ORDER.slice(ORDER.indexOf(stage));
}

/** Etapa con la que empieza un elemento de la cola. */
export function startingStage(item: QueueItem): HelpStage {
  return item.helpStage ?? (item.kind === 'new' ? 'guia' : 'lienzo');
}
