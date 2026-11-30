import type { Grade } from './grading';
import type { QueueItem } from './queue';

/** RF-04 y HU-02: la ayuda se retira por etapas. */
export type HelpStage = 'guia' | 'contorno' | 'lienzo';

const ORDER: readonly HelpStage[] = ['guia', 'contorno', 'lienzo'];

/**
 * ADR-0018; Tabla 9, Tarjeta: la etapa de ayuda se deriva de los repasos, como el resto de la
 * tarjeta. Sin repasos, la palabra se copia desde la guía. Si ya se intentó pero nunca se escribió
 * de memoria («otra vez» en todos los repasos), se retoma en el contorno: repetir la copia
 * completa no aporta y el lienzo en blanco solo, sin haberlo logrado nunca, desanima. Con un
 * acierto de memoria, se practica siempre en el lienzo en blanco, como pide el repaso (§3.4).
 * ADR-0023: «difícil» también es un acierto de memoria (con algún error o una pista).
 */
export function helpStageOf(reviews: readonly { readonly grade: Grade }[]): HelpStage {
  if (reviews.length === 0) {
    return 'guia';
  }
  return reviews.some((r) => r.grade !== 'again') ? 'lienzo' : 'contorno';
}

/** Etapas que se recorren en un intento: desde la de la tarjeta hasta el lienzo en blanco. */
export function stagesFrom(stage: HelpStage): HelpStage[] {
  return ORDER.slice(ORDER.indexOf(stage));
}

/**
 * Etapa con la que empieza un elemento de la cola. Espec. §3.4: «para un repaso se muestran el pinyin
 * y el significado, y el estudiante escribe el carácter de memoria». Un repaso empieza siempre en
 * blanco, aunque la tarjeta nunca se haya escrito bien (revisión del autor, sprint 4); el contorno
 * es solo para el aprendizaje.
 */
export function startingStage(item: QueueItem): HelpStage {
  return item.kind === 'review' ? 'lienzo' : (item.helpStage ?? 'guia');
}

/** ADR-0024: la etapa que sigue en el turno siguiente de la palabra; el lienzo en blanco es la última. */
export function nextStage(stage: HelpStage): HelpStage | null {
  return ORDER[ORDER.indexOf(stage) + 1] ?? null;
}

/**
 * ADR-0028, regla 3: el «nivel de ayuda» de Penpot es un tope. La palabra nunca recibe más ayuda que
 * la elegida, pero si su tarjeta ya pide menos, se respeta (ADR-0018).
 */
export function withHelpLimit(stage: HelpStage, limit: HelpStage): HelpStage {
  return ORDER.indexOf(stage) >= ORDER.indexOf(limit) ? stage : limit;
}
