import { describe, expect, it } from 'vitest';
import { createTsFsrsScheduler } from '../../../src/adapters/scheduling/ts-fsrs-scheduler';
import { exportBackup, importBackup } from '../../../src/application/backup-use-cases';
import { createBackup } from '../../../src/domain/backup';
import type { Review } from '../../../src/domain/review';
import { DEFAULT_SETTINGS } from '../../../src/domain/settings';
import { MemoryProgress } from '../../fakes/memory-progress';

// RF-14: importar dos veces el mismo archivo da el mismo resultado; un archivo
// dañado no modifica los datos (Tabla 7, RNF-06).
const review = (id: string, atMs: number, grade: Review['grade'] = 'good'): Review => ({
  id,
  wordId: '八',
  atMs,
  grade,
  errorsByChar: {},
  hints: 0,
  durationMs: 1000,
  deviceId: 'otro',
  schedulerVersion: 'fsrs-6',
});

const deps = (progress: MemoryProgress) => ({ progress, scheduler: createTsFsrsScheduler() });

describe('importar y exportar respaldo', () => {
  it('exporta el progreso local como texto JSON', async () => {
    const progress = new MemoryProgress();
    await progress.appendReviews([review('a', 10)]);
    const text = await exportBackup({ progress, nowMs: () => 50 });
    expect(JSON.parse(text)).toMatchObject({ exportedAtMs: 50, reviews: [expect.objectContaining({ id: 'a' })] });
  });

  it('importar fusiona repasos sin duplicar y recalcula la tarjeta', async () => {
    const progress = new MemoryProgress();
    await progress.appendReviews([review('a', 10)]);
    const file = JSON.stringify(createBackup({ reviews: [review('a', 10), review('b', 20, 'again')], settings: DEFAULT_SETTINGS, exportedAtMs: 30 }));
    const result = await importBackup(deps(progress), file);
    expect(result).toEqual({ ok: true, added: 1 });
    expect(progress.reviews.size).toBe(2);
    expect(progress.cards.get('八')?.reps).toBe(2);
  });

  it('importar dos veces el mismo archivo produce el mismo resultado', async () => {
    const progress = new MemoryProgress();
    const file = JSON.stringify(createBackup({ reviews: [review('a', 10), review('b', 20)], settings: DEFAULT_SETTINGS, exportedAtMs: 30 }));
    await importBackup(deps(progress), file);
    const cardsAfterFirst = JSON.stringify([...progress.cards.values()]);
    const second = await importBackup(deps(progress), file);
    expect(second).toEqual({ ok: true, added: 0 });
    expect(JSON.stringify([...progress.cards.values()])).toBe(cardsAfterFirst);
  });

  it('un archivo dañado devuelve el error y no cambia nada', async () => {
    const progress = new MemoryProgress();
    await progress.appendReviews([review('a', 10)]);
    const result = await importBackup(deps(progress), '{"format":"memozi-respaldo"');
    expect(result).toEqual({ ok: false, error: 'formato-invalido' });
    expect(progress.reviews.size).toBe(1);
    expect(progress.cards.size).toBe(0);
  });
});
