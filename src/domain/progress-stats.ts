import type { CardState } from './card';
import type { UtcOffset } from './calendar';
import type { Review } from './review';

/** Esqueleto (sprint 5, rojo): HU-09 y ADR-0031. */

export interface LevelStats {
  readonly level: number;
  readonly total: number;
  readonly aprendidas: number;
  readonly porRepasar: number;
  readonly nuevas: number;
}

export function levelBreakdown(_input: { readonly words: readonly { readonly id: string; readonly level: number }[]; readonly cards: readonly CardState[]; readonly nowMs: number; readonly utcOffset: UtcOffset }): LevelStats[] {
  return [];
}

export interface Streak {
  readonly dias: number;
  readonly ultimosSiete: readonly boolean[];
}

export function streakOf(_input: { readonly reviews: readonly Review[]; readonly nowMs: number; readonly utcOffset: UtcOffset }): Streak {
  return { dias: 0, ultimosSiete: [] };
}

export function reviewForecast(_input: { readonly cards: readonly CardState[]; readonly nowMs: number; readonly utcOffset: UtcOffset }): { dia: string; repasos: number }[] {
  return [];
}

export interface WeekAccuracy {
  readonly desde: string;
  readonly hasta: string;
  readonly repasos: number;
  readonly aciertos: number;
}

export function weeklyAccuracy(_input: { readonly reviews: readonly Review[]; readonly nowMs: number; readonly utcOffset: UtcOffset }): WeekAccuracy[] {
  return [];
}

export function recentlyLearned(_reviews: readonly Review[], _n: number): string[] {
  return [];
}
