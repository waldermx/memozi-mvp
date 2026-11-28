import { describe, expect, it } from 'vitest';
import type { CardState } from '../../../src/domain/card';
import { buildQueue } from '../../../src/domain/queue';

// HU-03: primero las tarjetas vencidas, de la más atrasada a la más reciente;
// después palabras nuevas hasta el límite que fija el ritmo.
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;

function card(wordId: string, dueMs: number): CardState {
  return {
    wordId,
    stage: 'review',
    stability: 5,
    difficulty: 5,
    dueMs,
    lastReviewMs: dueMs - HOUR,
    reps: 2,
    lapses: 0,
    scheduledDays: 1,
    learningSteps: 0,
  };
}

describe('buildQueue', () => {
  it('pone las tarjetas vencidas primero, de la más atrasada a la más reciente', () => {
    const cards = [card('b', NOW - HOUR), card('a', NOW - 5 * HOUR), card('c', NOW - 2 * HOUR)];
    const { items } = buildQueue({ cards, newWordIds: [], nowMs: NOW, newPerSession: 10 });
    expect(items.map((i) => i.wordId)).toEqual(['a', 'c', 'b']);
    expect(items.every((i) => i.kind === 'review')).toBe(true);
  });

  it('agrega palabras nuevas después de los repasos, en orden de lección, hasta el límite', () => {
    const cards = [card('vencida', NOW - HOUR)];
    const { items } = buildQueue({
      cards,
      newWordIds: ['n1', 'n2', 'n3', 'n4'],
      nowMs: NOW,
      newPerSession: 2,
    });
    expect(items).toEqual([
      { wordId: 'vencida', kind: 'review' },
      { wordId: 'n1', kind: 'new' },
      { wordId: 'n2', kind: 'new' },
    ]);
  });

  it('el límite de palabras nuevas no recorta los repasos vencidos', () => {
    const cards = [card('a', NOW - 3 * HOUR), card('b', NOW - 2 * HOUR), card('c', NOW - HOUR)];
    const { items } = buildQueue({ cards, newWordIds: ['n1'], nowMs: NOW, newPerSession: 0 });
    expect(items.map((i) => i.wordId)).toEqual(['a', 'b', 'c']);
  });

  it('no incluye tarjetas que aún no vencen y devuelve el próximo vencimiento', () => {
    const cards = [card('futura', NOW + 3 * HOUR), card('lejana', NOW + 9 * HOUR)];
    const result = buildQueue({ cards, newWordIds: [], nowMs: NOW, newPerSession: 10 });
    expect(result.items).toEqual([]);
    expect(result.nextDueMs).toBe(NOW + 3 * HOUR);
  });

  it('no repite como nueva una palabra que ya tiene tarjeta', () => {
    const cards = [card('ya', NOW + HOUR)];
    const { items } = buildQueue({ cards, newWordIds: ['ya', 'n1'], nowMs: NOW, newPerSession: 5 });
    expect(items).toEqual([{ wordId: 'n1', kind: 'new' }]);
  });

  it('sin nada pendiente ni palabras nuevas, la cola está vacía y no hay próximo repaso', () => {
    const result = buildQueue({ cards: [], newWordIds: [], nowMs: NOW, newPerSession: 5 });
    expect(result).toEqual({ items: [], nextDueMs: null });
  });
});
