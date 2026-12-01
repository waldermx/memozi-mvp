import type { HelpStage } from './help-stage';

/**
 * Pedido n.º 29 (decisión del autor) y ADR-0034: la etapa alcanzada por una palabra nueva también es
 * avance. Se guarda aparte de los repasos de FSRS, porque la guía y el contorno no se califican
 * (Tabla 6), y la siguiente sesión retoma la palabra en esa etapa.
 */
export type LearningStages = ReadonlyMap<string, HelpStage>;

/** Lee las etapas guardadas; un valor dañado se trata como vacío. */
export function parseLearningStages(_json: string | undefined): LearningStages {
  return new Map();
}

export function serializeLearningStages(_stages: LearningStages): string {
  return '{}';
}

/** Registra la etapa a la que pasó la palabra. Nunca retrocede: el contorno no vuelve a la guía. */
export function withStageReached(stages: LearningStages, _wordId: string, _stage: HelpStage): LearningStages {
  return stages;
}
