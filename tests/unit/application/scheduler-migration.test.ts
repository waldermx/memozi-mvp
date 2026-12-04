import { describe, expect, it } from 'vitest';
import { createTsFsrsScheduler, SCHEDULER_VERSION, TARGET_RETENTION } from '../../../src/adapters/scheduling/ts-fsrs-scheduler';
import { migrateScheduler } from '../../../src/application/scheduler-migration';
import { replayCard } from '../../../src/application/replay';
import type { Review } from '../../../src/domain/review';
import { MemoryProgress } from '../../fakes/memory-progress';

// ADR-0045 (H-08 de la revisión del 2026-12-03): al cambiar la retención o la escala, las tarjetas
// guardadas se recalculan con replayCard desde los repasos, en una sola escritura, una sola vez.
const DAY = 86_400_000;
const T0 = Date.parse('2026-11-27T15:00:00.000Z');

const review = (id: string, wordId: string, atMs: number, grade: Review['grade'], extra: Partial<Review> = {}): Review => ({
  id, wordId, atMs, grade, errorsByChar: {}, hints: 0, durationMs: 1000, deviceId: 'd', schedulerVersion: 'fsrs-6', ...extra,
});

/** Tarjeta calculada con la retención anterior (0,90): lo que guardaba la versión `fsrs-6`. */
async function sembrarConRetencionAnterior(progress: MemoryProgress, reviews: readonly Review[]): Promise<void> {
  const anterior = createTsFsrsScheduler(0.9);
  await progress.appendReviews(reviews);
  for (const wordId of new Set(reviews.map((r) => r.wordId))) {
    const card = replayCard(anterior, wordId, reviews);
    if (card !== null) {
      await progress.putCard(card);
    }
  }
  progress.writes.length = 0;
}

describe('versión del planificador (ADR-0045)', () => {
  it('nombra el algoritmo y la retención objetivo', () => {
    expect(SCHEDULER_VERSION).toBe('fsrs-6@r0.85');
    expect(SCHEDULER_VERSION.endsWith(`@r${String(TARGET_RETENTION)}`)).toBe(true);
  });
});

describe('migración del planificador al arrancar (ADR-0045)', () => {
  const scheduler = createTsFsrsScheduler();
  const deps = (progress: MemoryProgress) => ({ progress, scheduler, schedulerVersion: SCHEDULER_VERSION });
  const historial = [
    review('a1', '八', T0, 'good'),
    review('a2', '八', T0 + 3 * DAY, 'good'),
    review('a3', '八', T0 + 10 * DAY, 'easy'),
    review('b1', '一', T0 + DAY, 'hard'),
  ];

  it('recalcula todas las tarjetas guardadas con la versión anterior y anota la versión nueva', async () => {
    const progress = new MemoryProgress();
    await sembrarConRetencionAnterior(progress, historial);
    const antes = progress.cards.get('八');

    expect(await migrateScheduler(deps(progress))).toBe(2);

    const despues = progress.cards.get('八');
    expect(despues).toEqual(replayCard(scheduler, '八', historial));
    expect(despues?.dueMs).toBeGreaterThan(antes?.dueMs ?? Infinity);
    expect(progress.cards.get('一')).toEqual(replayCard(scheduler, '一', historial));
    expect(progress.meta.get('schedulerVersion')).toBe(SCHEDULER_VERSION);
  });

  it('no cambia los repasos: conservan la versión con la que se programaron', async () => {
    const progress = new MemoryProgress();
    await sembrarConRetencionAnterior(progress, historial);
    await migrateScheduler(deps(progress));
    expect([...progress.reviews.values()].map((r) => r.schedulerVersion)).toEqual(['fsrs-6', 'fsrs-6', 'fsrs-6', 'fsrs-6']);
  });

  it('escribe las tarjetas y la versión en una sola operación atómica', async () => {
    const progress = new MemoryProgress();
    await sembrarConRetencionAnterior(progress, historial);
    await migrateScheduler(deps(progress));
    expect(progress.writes).toEqual(['writeAtomically']);
  });

  it('es idempotente: con la versión al día no vuelve a escribir', async () => {
    const progress = new MemoryProgress();
    await sembrarConRetencionAnterior(progress, historial);
    await migrateScheduler(deps(progress));
    const tarjetas = JSON.stringify([...progress.cards.values()]);
    progress.writes.length = 0;

    expect(await migrateScheduler(deps(progress))).toBe(0);
    expect(progress.writes).toEqual([]);
    expect(JSON.stringify([...progress.cards.values()])).toBe(tarjetas);
  });

  it('recalcula también las palabras marcadas como conocidas (repasos «omitida», ADR-0046)', async () => {
    const progress = new MemoryProgress();
    const omitida = review('c1', '人', T0 + 2 * DAY, 'easy', { origen: 'omitida' });
    await sembrarConRetencionAnterior(progress, [...historial, omitida]);
    await migrateScheduler(deps(progress));
    expect(progress.cards.get('人')).toEqual(replayCard(scheduler, '人', [omitida]));
    expect(progress.reviews.get('c1')?.origen).toBe('omitida');
  });

  it('en una instalación nueva solo anota la versión', async () => {
    const progress = new MemoryProgress();
    expect(await migrateScheduler(deps(progress))).toBe(0);
    expect(progress.cards.size).toBe(0);
    expect(progress.meta.get('schedulerVersion')).toBe(SCHEDULER_VERSION);
  });

  it('si la escritura falla, la versión no se anota y el siguiente arranque lo reintenta', async () => {
    const progress = new MemoryProgress();
    await sembrarConRetencionAnterior(progress, historial);
    const original = progress.writeAtomically.bind(progress);
    progress.writeAtomically = () => Promise.reject(new Error('disco lleno'));
    await expect(migrateScheduler(deps(progress))).rejects.toThrow('disco lleno');
    expect(progress.meta.has('schedulerVersion')).toBe(false);

    progress.writeAtomically = original;
    expect(await migrateScheduler(deps(progress))).toBe(2);
    expect(progress.meta.get('schedulerVersion')).toBe(SCHEDULER_VERSION);
  });
});
