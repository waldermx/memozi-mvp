import { describe, expect, it } from 'vitest';
import { createTsFsrsScheduler, TARGET_RETENTION } from '../../src/adapters/scheduling/ts-fsrs-scheduler';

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

  it('traduce «excelente» a Easy y programa después de «bien»', () => {
    const scheduler = createTsFsrsScheduler();
    const state = scheduler.initialState('w-hao', T0);
    const good = scheduler.schedule(state, 'good', T0);
    const easy = scheduler.schedule(state, 'easy', T0);
    expect(easy.dueMs).toBeGreaterThan(good.dueMs);
    expect(easy.stage).toBe('review');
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

  it('usa retención objetivo de 0.85 y programa intervalos más largos que el 0.90 por defecto', () => {
    expect(TARGET_RETENTION).toBe(0.85);
    const scheduler85 = createTsFsrsScheduler();
    let state85 = scheduler85.initialState('w-hao', T0);
    state85 = scheduler85.schedule(state85, 'good', T0);
    state85 = scheduler85.schedule(state85, 'good', state85.dueMs);

    const scheduler90 = createTsFsrsScheduler(0.9);
    let state90 = scheduler90.initialState('w-hao', T0);
    state90 = scheduler90.schedule(state90, 'good', T0);
    state90 = scheduler90.schedule(state90, 'good', state90.dueMs);

    expect(state85.dueMs).toBeGreaterThan(state90.dueMs);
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
