import { describe, expect, it } from 'vitest';
import { overviewOf } from '../../../src/domain/progress-overview';
import type { CardState } from '../../../src/domain/card';
import type { Review } from '../../../src/domain/review';

// HU-09: palabras aprendidas, por repasar, nuevas y actividad de los últimos 30 días,
// calculadas solo a partir del registro local (Figura 3 y apartado 3.5).
const DAY = 86_400_000;
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const utcOffset = (): number => 0;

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
  helpStage: 'lienzo',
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
      utcOffset,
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
      utcOffset,
    });
    expect(overview.actividad).toHaveLength(30);
    expect(overview.actividad.at(-1)).toEqual({ dia: '2026-11-27', repasos: 2 });
    expect(overview.actividad.at(-3)).toEqual({ dia: '2026-11-25', repasos: 1 });
    expect(overview.actividad.reduce((s, d) => s + d.repasos, 0)).toBe(3);
  });

  // RF-02: «por repasar» usa la misma regla que la cola, para que el número coincida con la sesión.
  it('una tarjeta en repaso que vence más tarde hoy ya cuenta como por repasar', () => {
    const overview = overviewOf({
      words: ['a'],
      cards: [card('a', 'review', NOW + 3 * 3_600_000)],
      reviews: [],
      nowMs: NOW,
      utcOffset,
    });
    expect(overview.porRepasar).toBe(1);
  });

  // Tabla 14: zona horaria y cambio de horario.
  it('agrupa la actividad por el día local del estudiante', () => {
    const mexico = (): number => -360;
    const overview = overviewOf({
      words: [],
      cards: [],
      reviews: [rev('noche', Date.parse('2026-11-27T03:00:00.000Z'))], // 21:00 del 26 en México
      nowMs: NOW,
      utcOffset: mexico,
    });
    expect(overview.actividad.at(-2)).toEqual({ dia: '2026-11-26', repasos: 1 });
  });

  it('los 30 días son consecutivos aunque cambie el horario en la ventana', () => {
    const cambio = Date.parse('2026-11-01T07:00:00.000Z');
    const conCambio = (ms: number): number => (ms < cambio ? -300 : -360);
    const tarde = Date.parse('2026-11-15T05:30:00.000Z'); // 23:30 del 14 en UTC-6
    const overview = overviewOf({ words: [], cards: [], reviews: [], nowMs: tarde, utcOffset: conCambio });
    const dias = overview.actividad.map((d) => d.dia);
    expect(new Set(dias).size).toBe(30);
    expect(dias[0]).toBe('2026-10-16');
    expect(dias.at(-1)).toBe('2026-11-14');
  });
});
