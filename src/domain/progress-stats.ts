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

export interface AnswerCounts {
  readonly again: number;
  readonly hard: number;
  readonly good: number;
  readonly easy: number;
}

/** Penpot no lo tiene; es la gráfica «Answer buttons» de Anki: cuántas veces salió cada nota. */
export function answerCounts(input: Clocked & { readonly reviews: readonly Review[]; readonly days?: number }): AnswerCounts {
  const days = new Set(dayWindow(input.nowMs, input.utcOffset, input.days ?? 30));
  const counts = { again: 0, hard: 0, good: 0, easy: 0 };
  for (const review of input.reviews) {
    if (review.origen === 'omitida' || !days.has(localDayKey(review.atMs, input.utcOffset))) {
      continue;
    }
    counts[review.grade]++;
  }
  return counts;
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

export interface LevelRetention {
  readonly level: number;
  readonly repasos: number;
  /** Repasos sin «otra vez». */
  readonly retenidos: number;
}

/** «True retention» de Anki, por nivel HSK: la retención de cada mazo. */
export function retentionByLevel(input: { readonly words: readonly { readonly id: string; readonly level: number }[]; readonly reviews: readonly Review[] }): LevelRetention[] {
  const levelOf = new Map(input.words.map((word) => [word.id, word.level]));
  const acc = new Map<number, { repasos: number; retenidos: number }>();
  for (const review of input.reviews) {
    const level = levelOf.get(review.wordId);
    if (review.origen === 'omitida' || level === undefined) {
      continue;
    }
    const counts = acc.get(level) ?? { repasos: 0, retenidos: 0 };
    counts.repasos++;
    counts.retenidos += review.grade === 'again' ? 0 : 1;
    acc.set(level, counts);
  }
  return [...acc.entries()].sort(([a], [b]) => a - b).map(([level, counts]) => ({ level, ...counts }));
}

/** Tramos de intervalo de Anki, en días programados por FSRS. */
export const INTERVAL_BUCKETS: readonly (readonly [number, number | null])[] = [[1, 1], [2, 3], [4, 7], [8, 14], [15, 30], [31, 60], [61, null]];

export interface IntervalBucket {
  readonly desde: number;
  readonly hasta: number | null;
  readonly tarjetas: number;
}

/** Penpot no lo tiene; es la gráfica «Intervals» de Anki: cómo se reparten los próximos repasos. */
export function intervalDistribution(cards: readonly CardState[]): IntervalBucket[] {
  const learned = cards.filter((card) => card.stage === 'review');
  return INTERVAL_BUCKETS.map(([desde, hasta]) => ({
    desde,
    hasta,
    tarjetas: learned.filter((card) => card.scheduledDays >= desde && (hasta === null || card.scheduledDays <= hasta)).length,
  }));
}

export interface DifficultWord {
  readonly wordId: string;
  readonly repasos: number;
  /** Veces que salió «otra vez». */
  readonly fallos: number;
  /** Errores de trazo sumados en todos sus repasos. */
  readonly errores: number;
}

/**
 * Adaptación propia de los «leeches» de Anki: las palabras que más veces salieron «otra vez» y, en
 * empate, las que acumulan más errores de trazo. Solo aparecen las que fallaron alguna vez.
 */
export function hardestWords(reviews: readonly Review[], n = 5): DifficultWord[] {
  const acc = new Map<string, { repasos: number; fallos: number; errores: number }>();
  for (const review of reviews) {
    if (review.origen === 'omitida') {
      continue;
    }
    const counts = acc.get(review.wordId) ?? { repasos: 0, fallos: 0, errores: 0 };
    counts.repasos++;
    counts.fallos += review.grade === 'again' ? 1 : 0;
    counts.errores += Object.values(review.errorsByChar).reduce((sum, errors) => sum + errors, 0);
    acc.set(review.wordId, counts);
  }
  return [...acc.entries()]
    .map(([wordId, counts]) => ({ wordId, ...counts }))
    .filter((word) => word.fallos > 0)
    .sort((a, b) => b.fallos - a.fallos || b.errores - a.errores || b.repasos - a.repasos || (a.wordId < b.wordId ? -1 : 1))
    .slice(0, n);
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

export interface WeekAccuracy {
  readonly desde: string;
  readonly hasta: string;
  readonly repasos: number;
  /** Repasos sin errores ni pistas, sin revelar la respuesta. */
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
      week.aciertos += isCleanReview(review) ? 1 : 0;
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
