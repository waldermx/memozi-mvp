import type { HelpStage } from './help-stage';

/**
 * Pedido n.º 29 (decisión del autor) y ADR-0034: la etapa alcanzada por una palabra nueva también es
 * avance. Se guarda aparte de los repasos de FSRS, porque la guía y el contorno no se califican
 * (Tabla 6), y la siguiente sesión retoma la palabra en esa etapa.
 */
export type LearningStages = ReadonlyMap<string, HelpStage>;

const ORDER: readonly HelpStage[] = ['guia', 'contorno', 'lienzo'];

export function isStage(value: unknown): value is HelpStage {
  return (ORDER as readonly unknown[]).includes(value);
}

/** Lee las etapas guardadas; un valor dañado se trata como vacío y una etapa desconocida se descarta. */
export function parseLearningStages(json: string | undefined): LearningStages {
  if (json === undefined) {
    return new Map();
  }
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return new Map();
    }
    return new Map(Object.entries(parsed).filter((entry): entry is [string, HelpStage] => isStage(entry[1])));
  } catch {
    return new Map();
  }
}

export function serializeLearningStages(stages: LearningStages): string {
  return JSON.stringify(Object.fromEntries(stages));
}

/**
 * H-10 de la revisión del 2026-12-03: al importar un respaldo, cada palabra queda en la etapa más
 * avanzada de las dos fuentes; ninguna retrocede.
 */
export function mergeLearningStages(local: LearningStages, incoming: LearningStages): LearningStages {
  let merged = local;
  for (const [wordId, stage] of incoming) {
    merged = withStageReached(merged, wordId, stage);
  }
  return merged;
}

/** Registra la etapa a la que pasó la palabra. Nunca retrocede: el contorno no vuelve a la guía. */
export function withStageReached(stages: LearningStages, wordId: string, stage: HelpStage): LearningStages {
  const current = stages.get(wordId);
  if (current !== undefined && ORDER.indexOf(current) >= ORDER.indexOf(stage)) {
    return stages;
  }
  return new Map([...stages, [wordId, stage]]);
}
