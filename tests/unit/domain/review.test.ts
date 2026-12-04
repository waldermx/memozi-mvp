import { describe, expect, it } from 'vitest';
import { compareReviews, mergeReviews, type Review } from '../../../src/domain/review';

// ADR-0004 y ADR-0007: la fusión une conjuntos por identificador, es idempotente
// y no depende del orden en que llegan los conjuntos.
const r = (id: string, atMs: number, wordId = 'w-hao'): Review => ({
  id,
  wordId,
  atMs,
  grade: 'good',
  errorsByChar: {},
  hints: 0,
  durationMs: 4000,
  deviceId: 'dispositivo-a',
  schedulerVersion: 'fsrs-6',
});

describe('mergeReviews', () => {
  it('une dos conjuntos por identificador sin duplicar repasos', () => {
    const merged = mergeReviews([r('1', 10), r('2', 20)], [r('2', 20), r('3', 30)]);
    expect(merged.map((x) => x.id)).toEqual(['1', '2', '3']);
  });

  it('es idempotente: unir un conjunto consigo mismo no lo altera', () => {
    const a = [r('1', 10), r('2', 20)];
    expect(mergeReviews(a, a)).toEqual(a);
  });

  it('no depende del orden de los argumentos', () => {
    const a = [r('1', 10), r('x', 5)];
    const b = [r('2', 20), r('1', 10)];
    expect(mergeReviews(a, b)).toEqual(mergeReviews(b, a));
  });

  it('ordena por fecha y, en empate, por identificador', () => {
    const merged = mergeReviews([r('b', 10), r('a', 10)], [r('c', 5)]);
    expect(merged.map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });

  it('acepta conjuntos vacíos', () => {
    expect(mergeReviews([], [r('1', 1)])).toEqual([r('1', 1)]);
    expect(mergeReviews([], [])).toEqual([]);
  });
});

// H-20: un solo orden de repasos para toda la app.
describe('compareReviews (H-20)', () => {
  it('ordena por fecha y desempata por unidades de código, no según el idioma', () => {
    expect([r('a', 10), r('B', 10), r('c', 5)].sort(compareReviews).map((x) => x.id)).toEqual(['c', 'B', 'a']);
  });
});
