import type { TraceOutcome } from './grading';

export interface CharacterResult {
  readonly mistakes: number;
  readonly hints: number;
}

export interface WordOutcome {
  readonly outcome: TraceOutcome;
  readonly errorsByChar: Readonly<Record<string, number>>;
}

export function wordOutcome(_kind: TraceOutcome['kind'], _characters: readonly string[], _results: readonly CharacterResult[]): WordOutcome {
  throw new Error('sin implementar');
}
