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

/** Semanas que muestra el mapa de calor de Inicio (estilo GitHub/Anki). */
export const HEATMAP_WEEKS = 13;

/** Un repaso cuenta como acierto limpio si es «bien» o «excelente», sin pistas ni errores (ADR-0031). */
function isCleanReview(review: Review): boolean {
  return (review.grade === 'good' || review.grade === 'easy') && review.hints === 0 && Object.values(review.errorsByChar).every((errors) => errors === 0);
}

/** Los días locales de una ventana que termina hoy, del más antiguo al más reciente. */
function dayWindow(nowMs: number, utcOffset: UtcOffset, days: number): string[] {
  const today = localDayKey(nowMs, utcOffset);
  return Array.from({ length: days }, (_, i) => addDaysToKey(today, i - (days - 1)));
}

export interface DailyReviews {
  readonly dia: string;
  readonly repasos: number;
  /** Repasos sin «otra vez»: la retención de Anki. */
  readonly retenidos: number;
  /** Repasos «bien» o «excelente», sin pistas ni errores (ADR-0031). */
  readonly limpios: number;
  readonly ms: number;
}

/**
 * Estadísticas de Anki, adaptadas: repasos de cada día local de la ventana. Marcar una palabra como
 * conocida no cuenta. Es la gráfica «Repasos» de Anki con la retención encima.
 */
export function dailyReviews(input: Clocked & { readonly reviews: readonly Review[]; readonly days?: number }): DailyReviews[] {
  const days = dayWindow(input.nowMs, input.utcOffset, input.days ?? 30);
  const byDay = new Map(days.map((dia) => [dia, { dia, repasos: 0, retenidos: 0, limpios: 0, ms: 0 }]));
  for (const review of input.reviews) {
    if (review.origen === 'omitida') {
      continue;
    }
    const day = byDay.get(localDayKey(review.atMs, input.utcOffset));
    if (day === undefined) {
      continue;
    }
    day.repasos++;
    day.ms += review.durationMs;
    day.retenidos += review.grade === 'again' ? 0 : 1;
    day.limpios += isCleanReview(review) ? 1 : 0;
  }
  return days.map((dia) => byDay.get(dia) ?? { dia, repasos: 0, retenidos: 0, limpios: 0, ms: 0 });
}

export interface StudyTotals {
  readonly repasos: number;
  readonly retenidos: number;
  readonly ms: number;
  /** Días locales distintos con al menos un repaso. */
  readonly dias: number;
}

/** Totales de toda la colección, para la cabecera de Avances. */
export function studyTotals(input: Clocked & { readonly reviews: readonly Review[] }): StudyTotals {
  let repasos = 0;
  let retenidos = 0;
  let ms = 0;
  for (const review of input.reviews) {
    if (review.origen === 'omitida') {
      continue;
    }
    repasos++;
    retenidos += review.grade === 'again' ? 0 : 1;
    ms += review.durationMs;
  }
  return { repasos, retenidos, ms, dias: studiedDays(input.reviews, input.utcOffset).size };
}

export interface HeatDay {
  readonly dia: string;
  readonly repasos: number;
  /** Día posterior a hoy: la celda se deja vacía. */
  readonly futuro: boolean;
}

/**
 * Mapa de calor de Inicio: columnas de semanas, de la más antigua a la actual, y filas de lunes a
 * domingo. Cada palabra cuenta una vez por repaso real; las marcadas como conocidas no cuentan.
 */
export function heatmapOf(input: Clocked & { readonly reviews: readonly Review[] }): HeatDay[][] {
  const counts = new Map<string, number>();
  for (const review of input.reviews) {
    if (review.origen === 'omitida') {
      continue;
    }
    const key = localDayKey(review.atMs, input.utcOffset);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const today = localDayKey(input.nowMs, input.utcOffset);
  // Lunes = 0, domingo = 6; la última columna es la semana en curso.
  const weekday = (new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7;
  const first = addDaysToKey(today, -weekday - (HEATMAP_WEEKS - 1) * 7);
  return Array.from({ length: HEATMAP_WEEKS }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => {
      const dia = addDaysToKey(first, week * 7 + day);
      return { dia, repasos: counts.get(dia) ?? 0, futuro: dia > today };
    }),
  );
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
