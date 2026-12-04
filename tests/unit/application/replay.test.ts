import { describe, expect, it } from 'vitest';
import type { Scheduler } from '../../../src/application/ports';
import { replayCard } from '../../../src/application/replay';
import type { CardState } from '../../../src/domain/card';
import { mergeReviews, type Review } from '../../../src/domain/review';
import { createTsFsrsScheduler } from '../../../src/adapters/scheduling/ts-fsrs-scheduler';

// El estado de la tarjeta se recalcula desde sus repasos en orden (ADR-0004).
// Dos dispositivos que juntan los mismos repasos deben llegar al mismo estado.
const fakeScheduler: Scheduler = {
  initialState: (wordId, nowMs) => ({
    wordId,
    stage: 'new',
    stability: 0,
    difficulty: 0,
    dueMs: nowMs,
    lastReviewMs: null,
    reps: 0,
    lapses: 0,
    scheduledDays: 0,
    learningSteps: 0,
  }),
  schedule: (state, grade, nowMs) => ({
    ...state,
    reps: state.reps + 1,
    lapses: state.lapses + (grade === 'again' ? 1 : 0),
    lastReviewMs: nowMs,
    dueMs: nowMs + (grade === 'good' ? 86_400_000 : 60_000),
  }),
};

const rev = (id: string, atMs: number, grade: Review['grade']): Review => ({
  id,
  wordId: 'w-hao',
  atMs,
  grade,
  errorsByChar: {},
  hints: 0,
  durationMs: 1000,
  deviceId: 'd',
  schedulerVersion: 'fake',
});

describe('replayCard', () => {
  it('devuelve null si la palabra no tiene repasos', () => {
    expect(replayCard(fakeScheduler, 'w-hao', [])).toBeNull();
  });

  it('aplica los repasos en orden cronológico, sin importar el orden de entrada', () => {
    const reviews = [rev('2', 2000, 'again'), rev('1', 1000, 'good'), rev('3', 3000, 'good')];
    const sorted = [...reviews].sort((a, b) => a.atMs - b.atMs);
    expect(replayCard(fakeScheduler, 'w-hao', reviews)).toEqual(replayCard(fakeScheduler, 'w-hao', sorted));
  });

  it('reconstruye correctamente un historial con «excelente»', () => {
    const scheduler = createTsFsrsScheduler();
    const reviews = [rev('1', 1000, 'easy'), rev('2', 86401000, 'good')];
    const first = scheduler.schedule(scheduler.initialState('w-hao', 1000), 'easy', 1000);
    expect(replayCard(scheduler, 'w-hao', reviews)).toEqual({ ...scheduler.schedule(first, 'good', 86401000), helpStage: 'lienzo' });
  });

  it('dos dispositivos que se juntan en cualquier orden obtienen el mismo estado', () => {
    const a = [rev('1', 1000, 'good'), rev('2', 5000, 'again')];
    const b = [rev('3', 3000, 'good')];
    const left = replayCard(fakeScheduler, 'w-hao', mergeReviews(a, b));
    const right = replayCard(fakeScheduler, 'w-hao', mergeReviews(b, a));
    expect(left).toEqual(right);
    expect(left).toMatchObject({ reps: 3, lapses: 1 } satisfies Partial<CardState>);
  });

  // Tabla 9 y ADR-0018: la etapa de ayuda se recalcula con la tarjeta.
  it('recalcula la etapa de ayuda junto con la tarjeta', () => {
    expect(replayCard(fakeScheduler, 'w-hao', [rev('1', 1000, 'again')])?.helpStage).toBe('contorno');
    expect(replayCard(fakeScheduler, 'w-hao', [rev('1', 1000, 'again'), rev('2', 2000, 'good')])?.helpStage).toBe('lienzo');
  });

  // ADR-0004: el resultado no depende del orden de llegada, ni siquiera con dos repasos del mismo instante.
  it('desempata por identificador los repasos con la misma fecha', () => {
    const a = [rev('x', 1000, 'again'), rev('y', 1000, 'good')];
    expect(replayCard(fakeScheduler, 'w-hao', a)).toEqual(replayCard(fakeScheduler, 'w-hao', [...a].reverse()));
  });

  it('desempata igual que la fusión de repasos, por unidades de código (H-20)', () => {
    // compareReviews pone «B» antes que «a»: el último repaso es «bien».
    const mismaFecha = [rev('a', 1000, 'good'), rev('B', 1000, 'again')];
    expect(replayCard(fakeScheduler, 'w-hao', mismaFecha)?.dueMs).toBe(1000 + 86_400_000);
  });
});
