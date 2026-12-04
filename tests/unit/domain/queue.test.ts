import { describe, expect, it } from 'vitest';
import type { CardState } from '../../../src/domain/card';
import { buildQueue as buildQueueWithOffset, isDue, newWordsStartedOn, pendingRetries, type QueueInput, type QueueItem } from '../../../src/domain/queue';
import type { Review } from '../../../src/domain/review';
import { startingStage } from '../../../src/domain/help-stage';

// HU-03: primero las tarjetas vencidas, de la más atrasada a la más reciente;
// después palabras nuevas hasta el límite que fija el ritmo.
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;
// Fin del día local de NOW en UTC (el reloj sustituto vive en UTC).
const DAY_END = Date.parse('2026-11-27T23:59:59.999Z');
const utc = (): number => 0;
const buildQueue = (input: Omit<QueueInput, 'utcOffset'>): ReturnType<typeof buildQueueWithOffset> => buildQueueWithOffset({ ...input, utcOffset: utc });

function card(wordId: string, dueMs: number): CardState {
  return {
    wordId,
    stage: 'review',
    stability: 5,
    difficulty: 5,
    dueMs,
    lastReviewMs: NOW - 24 * HOUR,
    reps: 2,
    lapses: 0,
    scheduledDays: 1,
    learningSteps: 0,
    helpStage: 'lienzo',
  };
}

describe('buildQueue', () => {
  it('pone las tarjetas vencidas primero, de la más atrasada a la más reciente', () => {
    const cards = [card('b', NOW - HOUR), card('a', NOW - 5 * HOUR), card('c', NOW - 2 * HOUR)];
    const { items } = buildQueue({ cards, newWordIds: [], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 10 });
    expect(items.map((i) => i.wordId)).toEqual(['a', 'c', 'b']);
    expect(items.every((i) => i.kind === 'review')).toBe(true);
  });

  it('agrega palabras nuevas después de los repasos, en orden de lección, hasta el límite', () => {
    const cards = [card('vencida', NOW - HOUR)];
    const { items } = buildQueue({
      cards,
      newWordIds: ['n1', 'n2', 'n3', 'n4'],
      nowMs: NOW,
      dayEndMs: DAY_END,
      newPerDay: 2,
    });
    expect(items).toEqual([
      { wordId: 'vencida', kind: 'review', helpStage: 'lienzo' },
      { wordId: 'n1', kind: 'new' },
      { wordId: 'n2', kind: 'new' },
    ]);
  });

  it('el límite de palabras nuevas no recorta los repasos vencidos', () => {
    const cards = [card('a', NOW - 3 * HOUR), card('b', NOW - 2 * HOUR), card('c', NOW - HOUR)];
    const { items } = buildQueue({ cards, newWordIds: ['n1'], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 0 });
    expect(items.map((i) => i.wordId)).toEqual(['a', 'b', 'c']);
  });

  it('no incluye tarjetas que vencen otro día y devuelve el próximo vencimiento', () => {
    const cards = [card('mañana', NOW + 14 * HOUR), card('lejana', NOW + 40 * HOUR)];
    const result = buildQueue({ cards, newWordIds: [], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 10 });
    expect(result.items).toEqual([]);
    expect(result.nextDueMs).toBe(NOW + 14 * HOUR);
  });

  // RF-02: «presentar cada día las palabras vencidas». Los intervalos de FSRS en la etapa
  // de repaso son de días: una tarjeta que vence esta tarde se presenta desde la mañana.
  it('una tarjeta en repaso que vence más tarde hoy ya entra en la cola (cambio de día)', () => {
    const cards = [card('esta-tarde', NOW + 5 * HOUR)];
    const result = buildQueue({ cards, newWordIds: [], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 10 });
    expect(result.items).toEqual([{ wordId: 'esta-tarde', kind: 'review', helpStage: 'lienzo' }]);
  });

  it('aprendizaje y reaprendizaje trabajados hoy esperan al siguiente día local', () => {
    for (const stage of ['learning', 'relearning', 'review'] as const) {
      const trabajada: CardState = { ...card('paso', NOW + 10 * 60_000), stage, lastReviewMs: NOW };
      const input = { cards: [trabajada], newWordIds: [], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 0 };
      expect(buildQueue(input)).toEqual({ items: [], nextDueMs: DAY_END + 1 });
      expect(buildQueue({ ...input, nowMs: NOW + HOUR }).items).toEqual([]);
      expect(buildQueue({ ...input, nowMs: DAY_END + 1, dayEndMs: DAY_END + 24 * HOUR }).items.map((i) => i.wordId)).toEqual(['paso']);
    }
  });

  it('usa el día local para tarjetas antiguas con vencimiento de minutos', () => {
    const mexico = (): number => -360;
    const noche = Date.parse('2026-11-28T03:00:00Z'); // 21:00 del 27 en México
    const fin = Date.parse('2026-11-28T05:59:59.999Z');
    const cardState: CardState = { ...card('paso', noche + 60_000), stage: 'learning', lastReviewMs: noche };
    const input = { cards: [cardState], newWordIds: [], nowMs: noche + HOUR, dayEndMs: fin, newPerDay: 0, utcOffset: mexico };
    expect(buildQueueWithOffset(input)).toEqual({ items: [], nextDueMs: fin + 1 });
    expect(buildQueueWithOffset({ ...input, nowMs: fin + 1, dayEndMs: fin + 24 * HOUR }).items).toHaveLength(1);
  });

  it('isDue aplica la misma regla que la cola', () => {
    expect(isDue(card('hoy', NOW + HOUR), DAY_END, utc)).toBe(true);
    expect(isDue(card('mañana', DAY_END + 1), DAY_END, utc)).toBe(false);
    expect(isDue({ ...card('re', NOW + HOUR), stage: 'relearning' }, DAY_END, utc)).toBe(true);
  });

  it('no repite como nueva una palabra que ya tiene tarjeta', () => {
    const cards = [card('ya', DAY_END + HOUR)];
    const { items } = buildQueue({ cards, newWordIds: ['ya', 'n1'], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 5 });
    expect(items).toEqual([{ wordId: 'n1', kind: 'new' }]);
  });

  it('sin nada pendiente ni palabras nuevas, la cola está vacía y no hay próximo repaso', () => {
    const result = buildQueue({ cards: [], newWordIds: [], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 5 });
    expect(result).toEqual({ items: [], nextDueMs: null });
  });
});

// Tabla 9 y ADR-0018: el repaso empieza en la etapa de ayuda que guarda su tarjeta.
describe('etapa de ayuda en la cola', () => {
  it('un repaso empieza en blanco aunque su tarjeta guarde el contorno (§3.4)', () => {
    const { items } = buildQueue({
      cards: [{ ...card('empezada', NOW - 1000), stage: 'learning', helpStage: 'contorno' }],
      newWordIds: [],
      nowMs: NOW,
      dayEndMs: DAY_END,
      newPerDay: 0,
    });
    // §3.4 y revisión del autor: todo repaso se escribe en blanco, sin contorno.
    expect(items).toEqual([{ wordId: 'empezada', kind: 'review', helpStage: 'lienzo' }]);
  });
});

// Espec. RF-02 y HU-03, con el ADR-0026 (decisión del autor): el ritmo fija las palabras nuevas por
// día local, no por sesión. Una segunda sesión el mismo día trae solo lo que falte del cupo.
describe('límite de palabras nuevas por día (ADR-0026)', () => {
  it('descuenta las palabras nuevas ya empezadas hoy', () => {
    const { items } = buildQueue({ cards: [], newWordIds: ['n1', 'n2', 'n3'], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 3, newStartedToday: 2 });
    expect(items.map((i) => i.wordId)).toEqual(['n1']);
  });

  it('con el cupo cumplido no agrega ninguna, y nunca un número negativo', () => {
    const { items } = buildQueue({ cards: [], newWordIds: ['n1'], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 3, newStartedToday: 5 });
    expect(items).toEqual([]);
  });

  it('cuenta como empezada hoy la palabra cuyo primer repaso es de hoy, una sola vez', () => {
    const dia = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
    const reviews = [
      { wordId: 'ayer', atMs: NOW - 30 * HOUR },
      { wordId: 'ayer', atMs: NOW - HOUR },
      { wordId: 'hoy', atMs: NOW - 2 * HOUR },
      { wordId: 'hoy', atMs: NOW - HOUR },
      { wordId: 'otra', atMs: NOW },
    ];
    expect(newWordsStartedOn(reviews, dia, dia(NOW))).toBe(2);
  });

  it('no descuenta del cupo las palabras declaradas conocidas', () => {
    const dia = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
    const reviews = [
      { wordId: 'omitida', atMs: NOW - HOUR, origen: 'omitida' as const },
      { wordId: 'omitida', atMs: NOW },
      { wordId: 'estudiada', atMs: NOW },
    ];
    expect(newWordsStartedOn(reviews, dia, dia(NOW))).toBe(1);
  });

  // Revisión del ADR-0028 (decisión del autor): sin «nivel de ayuda», la nueva empieza en la guía.
  it('las palabras nuevas no traen etapa y empiezan en la guía (ADR-0018)', () => {
    const { items } = buildQueue({ cards: [], newWordIds: ['n1'], nowMs: NOW, dayEndMs: DAY_END, newPerDay: 3 });
    expect(items).toEqual([{ wordId: 'n1', kind: 'new' }]);
    expect(startingStage(items[0] as QueueItem)).toBe('guia');
  });
});

// H-20: los reintentos usan el mismo orden que la reproducción de la tarjeta (compareReviews).
describe('pendingRetries (H-20)', () => {
  const intento = (id: string, grade: Review['grade']): Review => ({ id, wordId: 'w', atMs: NOW, grade, errorsByChar: {}, hints: 0, durationMs: 1000, deviceId: 'd', schedulerVersion: 'fsrs-6' });

  it('con dos intentos en el mismo milisegundo, manda el último según compareReviews', () => {
    expect(pendingRetries([intento('a', 'good'), intento('B', 'again')])).toEqual(new Set());
    expect(pendingRetries([intento('a', 'again'), intento('B', 'good')])).toEqual(new Set(['w']));
  });
});
