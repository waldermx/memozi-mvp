import type { CardState } from './card';
import type { Review } from './review';

/**
 * Avances del estudiante (HU-09): se calculan solo a partir del registro local.
 * La fecha de cada día se recibe como función para que el cálculo no dependa de la zona horaria.
 */

export interface DailyActivity {
  readonly dia: string;
  readonly repasos: number;
}

export interface OverviewInput {
  /** Identificadores de todas las palabras del contenido. */
  readonly words: readonly string[];
  readonly cards: readonly CardState[];
  readonly reviews: readonly Review[];
  readonly nowMs: number;
  readonly dayKey?: (ms: number) => string;
  readonly utcOffset: (atMs: number) => number;
}

export interface Overview {
  readonly total: number;
  readonly aprendidas: number;
  readonly porRepasar: number;
  readonly nuevas: number;
  /** Treinta días que terminan hoy, del más antiguo al más reciente. */
  readonly actividad: readonly DailyActivity[];
}

const DAY_MS = 86_400_000;
const WINDOW_DAYS = 30;

export function overviewOf(input: OverviewInput): Overview {
  const { words, cards, reviews, nowMs } = input;
  const dayKey = input.dayKey ?? ((ms: number): string => new Date(ms).toISOString().slice(0, 10));
  const withCard = new Set(cards.map((c) => c.wordId));
  const aprendidas = cards.filter((c) => c.stage === 'review').length;
  const porRepasar = cards.filter((c) => c.dueMs <= nowMs).length;
  const nuevas = words.filter((w) => !withCard.has(w)).length;

  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => dayKey(nowMs - (WINDOW_DAYS - 1 - i) * DAY_MS));
  const counts = new Map<string, number>();
  for (const review of reviews) {
    const key = dayKey(review.atMs);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const actividad = days.map((dia) => ({ dia, repasos: counts.get(dia) ?? 0 }));

  return { total: words.length, aprendidas, porRepasar, nuevas, actividad };
}
