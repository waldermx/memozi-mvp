import type { CardState } from './card';
import { addDaysToKey, endOfLocalDayMs, localDayKey, type UtcOffset } from './calendar';
import { availableAtMs, isDue } from './queue';
import type { Review } from './review';

/**
 * Avances del estudiante (HU-09, RF-11, §3.5) y su resumen en Inicio (Penpot). ADR-0031 fija cada
 * cifra. Todo se calcula con el registro local y el día local del estudiante (ADR-0017, Tabla 14).
 */

export interface LevelStats {
  readonly level: number;
  readonly total: number;
  readonly aprendidas: number;
  readonly porRepasar: number;
  readonly nuevas: number;
}

interface Clocked {
  readonly nowMs: number;
  readonly utcOffset: UtcOffset;
}

/** HU-09: «aprendidas, por repasar y nuevas por nivel». */
export function levelBreakdown(input: Clocked & { readonly words: readonly { readonly id: string; readonly level: number }[]; readonly cards: readonly CardState[]; readonly retryWordIds?: ReadonlySet<string> }): LevelStats[] {
  const dayEndMs = endOfLocalDayMs(input.nowMs, input.utcOffset);
  const cards = new Map(input.cards.map((c) => [c.wordId, c]));
  const levels = [...new Set(input.words.map((w) => w.level))].sort((a, b) => a - b);
  return levels.map((level) => {
    const own = input.words.filter((w) => w.level === level);
    const withCard = own.flatMap((w) => cards.get(w.id) ?? []);
    return {
      level,
      total: own.length,
      aprendidas: withCard.filter((c) => c.stage === 'review').length,
      // RF-02: la misma regla que la cola, para que Avances y la sesión coincidan.
      porRepasar: withCard.filter((c) => isDue(c, dayEndMs, input.utcOffset, input.retryWordIds?.has(c.wordId))).length,
      nuevas: own.length - withCard.length,
    };
  });
}

export interface Streak {
  readonly dias: number;
  /** Los últimos siete días locales, del más antiguo a hoy: ¿hubo repasos? (Penpot «Inicio»). */
  readonly ultimosSiete: readonly boolean[];
}

function studiedDays(reviews: readonly Review[], utcOffset: UtcOffset): Set<string> {
  return new Set(reviews.filter((r) => r.origen !== 'omitida').map((r) => localDayKey(r.atMs, utcOffset)));
}

/**
 * §3.5: la racha es información, no castigo. ADR-0031: días locales seguidos con repasos; si hoy
 * todavía no hay, cuenta hasta ayer, para no perderse antes de que termine el día.
 */
export function streakOf(input: Clocked & { readonly reviews: readonly Review[] }): Streak {
  const days = studiedDays(input.reviews, input.utcOffset);
  const today = localDayKey(input.nowMs, input.utcOffset);
  let day = days.has(today) ? today : addDaysToKey(today, -1);
  let dias = 0;
  while (days.has(day)) {
    dias++;
    day = addDaysToKey(day, -1);
  }
  const ultimosSiete = Array.from({ length: 7 }, (_, i) => days.has(addDaysToKey(today, i - 6)));
  return { dias, ultimosSiete };
}

/** Penpot «Previsión de repasos · 7 días»: las atrasadas cuentan hoy, porque ahí se repasan. */
export function reviewForecast(input: Clocked & { readonly cards: readonly CardState[]; readonly retryWordIds?: ReadonlySet<string>; readonly dias?: number }): { dia: string; repasos: number }[] {
  const today = localDayKey(input.nowMs, input.utcOffset);
  const dias = Array.from({ length: input.dias ?? 7 }, (_, i) => addDaysToKey(today, i));
  const counts = new Map<string, number>();
  for (const card of input.cards) {
    const due = availableAtMs(card, input.utcOffset, input.retryWordIds?.has(card.wordId));
    const key = due <= input.nowMs ? today : localDayKey(due, input.utcOffset);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return dias.map((dia) => ({ dia, repasos: counts.get(dia) ?? 0 }));
}

export interface WeekAccuracy {
  readonly desde: string;
  readonly hasta: string;
  readonly repasos: number;
  /** Repasos con «bien»: sin errores ni pistas (Tabla 6, ADR-0023). */
  readonly aciertos: number;
}

const WEEKS = 4;

/** Penpot «Aciertos por semana»: cuatro bloques de siete días que terminan hoy (S1, el más antiguo). */
export function weeklyAccuracy(input: Clocked & { readonly reviews: readonly Review[] }): WeekAccuracy[] {
  const today = localDayKey(input.nowMs, input.utcOffset);
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const hasta = addDaysToKey(today, -7 * (WEEKS - 1 - i));
    return { desde: addDaysToKey(hasta, -6), hasta, repasos: 0, aciertos: 0 };
  });
  for (const review of input.reviews) {
    if (review.origen === 'omitida') { continue; }
    const key = localDayKey(review.atMs, input.utcOffset);
    // Las claves AAAA-MM-DD se comparan como texto en orden de calendario.
    const week = weeks.find((w) => w.desde <= key && key <= w.hasta);
    if (week !== undefined) {
      week.repasos++;
      week.aciertos += review.grade === 'good' ? 1 : 0;
    }
  }
  return weeks;
}

/**
 * Penpot «Últimos caracteres aprendidos»: las palabras escritas de memoria por primera vez (un «bien» o
 * un «difícil») más recientemente.
 */
export function recentlyLearned(reviews: readonly Review[], n: number): string[] {
  const firstLearned = new Map<string, number>();
  for (const r of reviews) {
    if (r.origen !== 'omitida' && r.grade !== 'again') {
      firstLearned.set(r.wordId, Math.min(firstLearned.get(r.wordId) ?? Infinity, r.atMs));
    }
  }
  return [...firstLearned.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id]) => id);
}
