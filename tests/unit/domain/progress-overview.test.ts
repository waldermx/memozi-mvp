import { describe, expect, it } from 'vitest';
import { overviewOf } from '../../../src/domain/progress-overview';
import type { CardState } from '../../../src/domain/card';
import type { Review } from '../../../src/domain/review';

// HU-09: palabras aprendidas, por repasar, nuevas y actividad de los últimos 30 días,
// calculadas solo a partir del registro local (Figura 3 y apartado 3.5).
const DAY = 86_400_000;
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const dayKey = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const card = (wordId: string, stage: CardState['stage'], dueMs: number): CardState => ({
  wordId,
  stage,
  stability: 4,
  difficulty: 5,
  dueMs,
  lastReviewMs: NOW - DAY,
  reps: 2,
  lapses: 0,
  scheduledDays: 1,
  learningSteps: 0,
});

const rev = (id: string, atMs: number): Review => ({
  id,
  wordId: 'w',
  atMs,
  grade: 'good',
  errorsByChar: {},
  hints: 0,
  durationMs: 1000,
  deviceId: 'd',
  schedulerVersion: 'fsrs-6',
});

describe('avances', () => {
  it('cuenta aprendidas, por repasar y nuevas sobre el contenido completo', () => {
    const overview = overviewOf({
      words: ['a', 'b', 'c', 'd'],
      cards: [card('a', 'review', NOW + DAY), card('b', 'review', NOW - 1), card('c', 'learning', NOW + DAY)],
      reviews: [],
      nowMs: NOW,
      dayKey,
    });
    expect(overview.aprendidas).toBe(2);
    expect(overview.porRepasar).toBe(1);
    expect(overview.nuevas).toBe(1);
    expect(overview.total).toBe(4);
  });

  it('la actividad son 30 días que terminan hoy, con repasos por día', () => {
    const overview = overviewOf({
      words: [],
      cards: [],
      reviews: [rev('1', NOW), rev('2', NOW - 1000), rev('3', NOW - 2 * DAY), rev('viejo', NOW - 40 * DAY)],
      nowMs: NOW,
      dayKey,
    });
    expect(overview.actividad).toHaveLength(30);
    expect(overview.actividad.at(-1)).toEqual({ dia: '2026-11-27', repasos: 2 });
    expect(overview.actividad.at(-3)).toEqual({ dia: '2026-11-25', repasos: 1 });
    expect(overview.actividad.reduce((s, d) => s + d.repasos, 0)).toBe(3);
  });
});
