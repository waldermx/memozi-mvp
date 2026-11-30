import { describe, expect, it } from 'vitest';
import { createTsFsrsScheduler } from '../../src/adapters/scheduling/ts-fsrs-scheduler';

// El adaptador traduce el puerto Scheduler (dominio) a ts-fsrs (ADR-0003).
const T0 = Date.parse('2026-11-27T12:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

describe('TsFsrsScheduler (adaptador del puerto Scheduler)', () => {
  it('crea una tarjeta nueva, vencida desde el principio, en etapa new', () => {
    const scheduler = createTsFsrsScheduler();
    const state = scheduler.initialState('w-ni-hao', T0);
    expect(state.wordId).toBe('w-ni-hao');
    expect(state.stage).toBe('new');
    expect(state.reps).toBe(0);
    expect(state.dueMs).toBeLessThanOrEqual(T0);
  });

  it('programa un repaso «bien» más lejos que uno «otra vez»', () => {
    const scheduler = createTsFsrsScheduler();
    const start = scheduler.initialState('w-hao', T0);
    const good = scheduler.schedule(start, 'good', T0);
    const again = scheduler.schedule(start, 'again', T0);
    expect(good.dueMs).toBeGreaterThan(again.dueMs);
    expect(good.reps).toBe(1);
    expect(good.stability).toBeGreaterThan(0);
  });

  it('ADR-0023: «difícil» (Rating.Hard) programa entre «otra vez» y «bien»', () => {
    const scheduler = createTsFsrsScheduler();
    let state = scheduler.initialState('w-hao', T0);
    state = scheduler.schedule(state, 'good', T0);
    state = scheduler.schedule(state, 'good', state.dueMs);
    const now = state.dueMs;
    const again = scheduler.schedule(state, 'again', now);
    const hard = scheduler.schedule(state, 'hard', now);
    const good = scheduler.schedule(state, 'good', now);
    expect(hard.dueMs).toBeGreaterThan(again.dueMs);
    expect(good.dueMs).toBeGreaterThan(hard.dueMs);
    // «Difícil» no es un olvido: la tarjeta no suma un lapso.
    expect(hard.lapses).toBe(state.lapses);
    expect(again.lapses).toBe(state.lapses + 1);
  });

  it('el siguiente intervalo crece tras repasos «bien» sucesivos', () => {
    const scheduler = createTsFsrsScheduler();
    let state = scheduler.initialState('w-hao', T0);
    let now = T0;
    const intervals: number[] = [];
    for (let i = 0; i < 4; i++) {
      state = scheduler.schedule(state, 'good', now);
      intervals.push(state.dueMs - now);
      now = state.dueMs;
    }
    expect(intervals.at(-1)).toBeGreaterThan(intervals[0] ?? 0);
    expect(intervals.at(-1)).toBeGreaterThanOrEqual(DAY);
  });

  it('es determinista: la misma secuencia de repasos produce el mismo estado', () => {
    const scheduler = createTsFsrsScheduler();
    const run = () => {
      let state = scheduler.initialState('w-hao', T0);
      const times = [T0, T0 + 2 * DAY, T0 + 9 * DAY];
      const grades = ['good', 'again', 'good'] as const;
      times.forEach((t, i) => {
        state = scheduler.schedule(state, grades[i] ?? 'good', t);
      });
      return state;
    };
    expect(run()).toEqual(run());
  });
});
