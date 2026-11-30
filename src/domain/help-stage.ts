import type { Grade } from './grading';
import type { QueueItem } from './queue';

export type HelpStage = 'guia' | 'contorno' | 'lienzo';

export function helpStageOf(_reviews: readonly { readonly grade: Grade }[]): HelpStage {
  return 'lienzo';
}

export function stagesFrom(_stage: HelpStage): HelpStage[] {
  return ['lienzo'];
}

export function startingStage(_item: QueueItem): HelpStage {
  return 'lienzo';
}
