import type { CardState } from './card';
import { addDaysToKey, endOfLocalDayMs, localDayKey, type UtcOffset } from './calendar';
import { isDue, pendingRetries } from './queue';
import type { Review } from './review';

/**
 * Avances del estudiante (HU-09): se calculan solo a partir del registro local.
 * El desfase horario se recibe como función para que el cálculo no dependa de la zona del sistema.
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
  /** Desfase de la zona horaria del estudiante (Tabla 14). */
  readonly utcOffset: UtcOffset;
}

export interface Overview {
  readonly total: number;
  readonly aprendidas: number;
  readonly porRepasar: number;
  readonly nuevas: number;
  /** Treinta días que terminan hoy, del más antiguo al más reciente. */
  readonly actividad: readonly DailyActivity[];
}

const WINDOW_DAYS = 30;

export function overviewOf(input: OverviewInput): Overview {
  const { words, cards, reviews, nowMs, utcOffset } = input;
  const dayKey = (ms: number): string => localDayKey(ms, utcOffset);
  const dayEndMs = endOfLocalDayMs(nowMs, utcOffset);
  const withCard = new Set(cards.map((c) => c.wordId));
  const aprendidas = cards.filter((c) => c.stage === 'review').length;
  // RF-02: la misma regla que la cola, para que Inicio, Avances y la sesión coincidan.
  const retries = pendingRetries(reviews);
  const porRepasar = cards.filter((c) => isDue(c, dayEndMs, utcOffset, retries.has(c.wordId))).length;
  const nuevas = words.filter((w) => !withCard.has(w)).length;

  // Tabla 14: días de calendario local, no bloques de 24 h, para no saltar ni repetir un día
  // cuando cambia el horario.
  const today = dayKey(nowMs);
  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => addDaysToKey(today, i - (WINDOW_DAYS - 1)));
  const counts = new Map<string, number>();
  for (const review of reviews) {
    if (review.origen === 'omitida') { continue; }
    const key = dayKey(review.atMs);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const actividad = days.map((dia) => ({ dia, repasos: counts.get(dia) ?? 0 }));

  return { total: words.length, aprendidas, porRepasar, nuevas, actividad };
}
