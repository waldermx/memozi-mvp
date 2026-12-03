import { describe, expect, it } from 'vitest';
import type { CardState } from '../../../src/domain/card';
import type { Grade } from '../../../src/domain/grading';
import { answerCounts, dailyReviews, hardestWords, heatmapOf, HEATMAP_WEEKS, intervalDistribution, levelBreakdown, recentlyLearned, retentionByLevel, reviewForecast, streakOf, studyTotals, weeklyAccuracy } from '../../../src/domain/progress-stats';
import type { Review } from '../../../src/domain/review';

// HU-09, RF-11 y §3.5: avances calculados solo con el registro local. ADR-0031 fija cada cifra.
const DAY = 86_400_000;
const HOUR = 3_600_000;
const NOW = Date.parse('2026-11-27T12:00:00.000Z'); // viernes
const utc = (): number => 0;

const card = (wordId: string, stage: CardState['stage'], dueMs: number): CardState => ({
  wordId, stage, stability: 4, difficulty: 5, dueMs, lastReviewMs: NOW - DAY, reps: 2, lapses: 0, scheduledDays: 1, learningSteps: 0, helpStage: 'lienzo',
});
const rev = (wordId: string, atMs: number, grade: Grade = 'good'): Review => ({
  id: `${wordId}-${String(atMs)}`, wordId, atMs, grade, errorsByChar: {}, hints: 0, durationMs: 1, deviceId: 'd', schedulerVersion: 'fsrs-6',
});

describe('avances por nivel (HU-09, ADR-0031)', () => {
  it('cuenta aprendidas, por repasar y nuevas en cada nivel', () => {
    const words = [{ id: 'a', level: 1 }, { id: 'b', level: 1 }, { id: 'c', level: 2 }, { id: 'd', level: 3 }] as const;
    const cards = [card('a', 'review', NOW + DAY), card('b', 'review', NOW - HOUR), card('c', 'learning', NOW - HOUR)];
    expect(levelBreakdown({ words, cards, nowMs: NOW, utcOffset: utc })).toEqual([
      { level: 1, total: 2, aprendidas: 2, porRepasar: 1, nuevas: 0 },
      { level: 2, total: 1, aprendidas: 0, porRepasar: 1, nuevas: 0 },
      { level: 3, total: 1, aprendidas: 0, porRepasar: 0, nuevas: 1 },
    ]);
  });
});

describe('racha (§3.5, ADR-0031)', () => {
  it('marcar una palabra conocida no cuenta como día estudiado ni como acierto', () => {
    const omitida: Review = { ...rev('a', NOW, 'easy'), origen: 'omitida' };
    expect(streakOf({ reviews: [omitida], nowMs: NOW, utcOffset: utc }).dias).toBe(0);
    expect(weeklyAccuracy({ reviews: [omitida], nowMs: NOW, utcOffset: utc }).at(-1)).toMatchObject({ repasos: 0, aciertos: 0 });
    expect(recentlyLearned([omitida], 4)).toEqual([]);
  });
  it('cuenta los días locales seguidos con repasos hasta hoy', () => {
    const s = streakOf({ reviews: [rev('a', NOW), rev('b', NOW - DAY), rev('c', NOW - 2 * DAY), rev('d', NOW - 4 * DAY)], nowMs: NOW, utcOffset: utc });
    expect(s.dias).toBe(3);
    expect(s.ultimosSiete).toEqual([false, false, true, false, true, true, true]);
  });

  // ADR-0031, alternativa descartada: cortar la racha a medianoche. Hoy, sin repasos todavía, no se pierde.
  it('si hoy todavía no hay repasos, la racha cuenta hasta ayer', () => {
    const s = streakOf({ reviews: [rev('b', NOW - DAY), rev('c', NOW - 2 * DAY)], nowMs: NOW, utcOffset: utc });
    expect(s.dias).toBe(2);
    expect(s.ultimosSiete.at(-1)).toBe(false);
  });

  it('se corta si falta un día anterior a ayer', () => {
    expect(streakOf({ reviews: [rev('c', NOW - 2 * DAY)], nowMs: NOW, utcOffset: utc }).dias).toBe(0);
  });

  // Tabla 14: el día es el del reloj local.
  it('usa el día local: un repaso a las 21:00 en México es del mismo día', () => {
    const mexico = (): number => -360;
    const ahora = Date.parse('2026-11-28T03:30:00.000Z'); // 21:30 del 27 en México
    const s = streakOf({ reviews: [rev('a', Date.parse('2026-11-27T15:00:00.000Z'))], nowMs: ahora, utcOffset: mexico });
    expect(s.dias).toBe(1);
    expect(s.ultimosSiete.at(-1)).toBe(true);
  });
});

describe('previsión de repasos a 7 días (Penpot, ADR-0031)', () => {
  it('muestra mañana la tarjeta estudiada hoy, igual que la cola', () => {
    const cards = [{ ...card('a', 'learning', NOW + 60_000), lastReviewMs: NOW }];
    expect(levelBreakdown({ words: [{ id: 'a', level: 1 }], cards, nowMs: NOW, utcOffset: utc })[0]?.porRepasar).toBe(0);
    expect(reviewForecast({ cards, nowMs: NOW, utcOffset: utc }).map((d) => d.repasos)).toEqual([0, 1, 0, 0, 0, 0, 0]);
  });
  it('cuenta las tarjetas que vencen cada día desde hoy; las atrasadas, hoy', () => {
    const cards = [card('a', 'review', NOW - 3 * DAY), card('b', 'review', NOW + HOUR), card('c', 'review', NOW + 2 * DAY), card('d', 'review', NOW + 9 * DAY)];
    const f = reviewForecast({ cards, nowMs: NOW, utcOffset: utc });
    expect(f.map((d) => d.repasos)).toEqual([2, 0, 1, 0, 0, 0, 0]);
    expect(f[0]?.dia).toBe('2026-11-27');
    expect(f.at(-1)?.dia).toBe('2026-12-03');
  });
});

describe('aciertos por semana (Penpot, ADR-0031)', () => {
  it('cuatro semanas que terminan hoy, de la más antigua a la más reciente, con repasos y «bien»', () => {
    const reviews = [rev('a', NOW, 'good'), rev('b', NOW - DAY, 'hard'), rev('c', NOW - 8 * DAY, 'again'), rev('d', NOW - 30 * DAY, 'good')];
    const w = weeklyAccuracy({ reviews, nowMs: NOW, utcOffset: utc });
    expect(w.map((s) => [s.repasos, s.aciertos])).toEqual([[0, 0], [0, 0], [1, 0], [2, 1]]);
    expect(w.at(-1)?.desde).toBe('2026-11-21');
    expect(w.at(-1)?.hasta).toBe('2026-11-27');
  });

  // ADR-0031, alternativa descartada: «difícil» no es un acierto (lleva errores o una pista).
  it('«difícil» no cuenta como acierto', () => {
    const w = weeklyAccuracy({ reviews: [rev('a', NOW, 'hard')], nowMs: NOW, utcOffset: utc });
    expect(w.at(-1)).toMatchObject({ repasos: 1, aciertos: 0 });
  });

  it('solo cuenta los repasos sin errores ni pistas, incluso con notas altas', () => {
    const reviews = [rev('a', NOW, 'easy'), { ...rev('b', NOW, 'easy'), errorsByChar: { 八: 1 } }, { ...rev('c', NOW, 'good'), errorsByChar: { 八: 2 } }];
    expect(weeklyAccuracy({ reviews, nowMs: NOW, utcOffset: utc }).at(-1)).toMatchObject({ repasos: 3, aciertos: 1 });
  });
});

describe('mapa de calor de Inicio (ADR-0031)', () => {
  it('va de lunes a domingo, termina en la semana actual y deja vacío el futuro', () => {
    const mapa = heatmapOf({ reviews: [rev('a', NOW), rev('b', NOW - DAY)], nowMs: NOW, utcOffset: utc });
    expect(mapa).toHaveLength(HEATMAP_WEEKS);
    expect(mapa.every((semana) => semana.length === 7)).toBe(true);
    expect(mapa[0]?.[0]?.dia).toBe('2026-08-31');
    expect(mapa.at(-1)?.map((d) => d.dia)).toEqual(['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
    expect(mapa.at(-1)?.[4]).toMatchObject({ repasos: 1, futuro: false });
    expect(mapa.at(-1)?.[5]).toMatchObject({ repasos: 0, futuro: true });
  });

  it('no cuenta las palabras marcadas como conocidas', () => {
    const omitida: Review = { ...rev('a', NOW, 'easy'), origen: 'omitida' };
    expect(heatmapOf({ reviews: [omitida], nowMs: NOW, utcOffset: utc }).flat().every((d) => d.repasos === 0)).toBe(true);
  });
});

describe('últimos caracteres aprendidos (Penpot «Inicio», ADR-0031)', () => {
  it('las cuatro palabras escritas de memoria por primera vez más recientemente', () => {
    const reviews = [
      rev('a', NOW - 5 * HOUR), rev('b', NOW - 4 * HOUR), rev('c', NOW - 3 * HOUR, 'again'), rev('d', NOW - 2 * HOUR, 'hard'),
      rev('e', NOW - HOUR), rev('f', NOW - 30 * HOUR), rev('a', NOW),
    ];
    expect(recentlyLearned(reviews, 4)).toEqual(['e', 'd', 'b', 'a']);
  });

  it('una palabra que solo tuvo «otra vez» no está aprendida', () => {
    expect(recentlyLearned([rev('c', NOW, 'again')], 4)).toEqual([]);
  });
});

// ADR-0049: estadísticas estilo Anki, con las cifras que sí mide MemoZi.
describe('repasos por día (ADR-0049)', () => {
  it('llena los 30 días locales y separa los repasos con y sin «otra vez»', () => {
    const conError: Review = { ...rev('c', NOW - 26 * HOUR, 'hard'), errorsByChar: { 学: 2 }, durationMs: 60_000 };
    const omitida: Review = { ...rev('d', NOW, 'easy'), origen: 'omitida' };
    const dias = dailyReviews({ reviews: [rev('a', NOW, 'good'), rev('b', NOW, 'again'), conError, omitida], nowMs: NOW, utcOffset: utc });
    expect(dias).toHaveLength(30);
    expect(dias.at(-1)).toEqual({ dia: '2026-11-27', repasos: 2, retenidos: 1, limpios: 1, ms: 2 });
    expect(dias.at(-2)).toEqual({ dia: '2026-11-26', repasos: 1, retenidos: 1, limpios: 0, ms: 60_000 });
  });
});

describe('respuestas y totales (ADR-0049)', () => {
  it('cuenta cada nota en la ventana y deja fuera las palabras conocidas', () => {
    const omitida: Review = { ...rev('d', NOW, 'easy'), origen: 'omitida' };
    expect(answerCounts({ reviews: [rev('a', NOW, 'again'), rev('b', NOW, 'hard'), rev('c', NOW, 'good'), rev('c', NOW, 'easy'), omitida], nowMs: NOW, utcOffset: utc })).toEqual({ again: 1, hard: 1, good: 1, easy: 1 });
  });

  it('suma repasos, aciertos, tiempo y días distintos', () => {
    const lento: Review = { ...rev('b', NOW - DAY, 'again'), durationMs: 120_000 };
    expect(studyTotals({ reviews: [rev('a', NOW), lento, rev('a', NOW)], nowMs: NOW, utcOffset: utc })).toEqual({ repasos: 3, retenidos: 2, ms: 120_002, dias: 2 });
  });
});

describe('retención por nivel (ADR-0049)', () => {
  it('calcula «true retention» por nivel HSK', () => {
    const words = [{ id: 'a', level: 1 }, { id: 'b', level: 1 }, { id: 'c', level: 2 }] as const;
    expect(retentionByLevel({ words, reviews: [rev('a', NOW, 'good'), rev('b', NOW, 'again'), rev('c', NOW, 'hard')] })).toEqual([
      { level: 1, repasos: 2, retenidos: 1 },
      { level: 2, repasos: 1, retenidos: 1 },
    ]);
  });
});

describe('intervalos y palabras difíciles (ADR-0049)', () => {
  const withDays = (wordId: string, stage: CardState['stage'], scheduledDays: number): CardState => ({ ...card(wordId, stage, NOW), scheduledDays });

  it('reparte las tarjetas aprendidas en los tramos de Anki', () => {
    const cards = [withDays('a', 'review', 1), withDays('b', 'review', 5), withDays('c', 'review', 30), withDays('d', 'review', 100), withDays('e', 'learning', 3)];
    expect(intervalDistribution(cards).map((b) => b.tarjetas)).toEqual([1, 0, 1, 0, 1, 0, 1]);
  });

  it('ordena por fallos y, en empate, por errores de trazo', () => {
    const fallos = [rev('a', NOW, 'again'), rev('a', NOW, 'again'), rev('b', NOW, 'again'), { ...rev('b', NOW, 'good'), errorsByChar: { 学: 3 } }, rev('c', NOW, 'good')];
    expect(hardestWords(fallos).map((w) => [w.wordId, w.fallos, w.errores])).toEqual([['a', 2, 0], ['b', 1, 3]]);
  });
});

describe('previsión a 30 días (ADR-0049)', () => {
  it('devuelve tantas columnas como días se piden', () => {
    expect(reviewForecast({ cards: [card('a', 'review', NOW + 20 * DAY)], nowMs: NOW, utcOffset: utc, dias: 30 })).toHaveLength(30);
  });
});
