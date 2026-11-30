import { describe, expect, it } from 'vitest';
import { completeItem, currentItem, startSession, summarizeSession } from '../../../src/domain/session';
import type { QueueItem } from '../../../src/domain/queue';

// Tabla 6 y HU-07: «otra vez» devuelve la palabra al final de la cola de la sesión;
// el resumen cuenta aciertos a la primera sin mensajes de culpa.
const items: QueueItem[] = [
  { wordId: 'a', kind: 'review' },
  { wordId: 'b', kind: 'new' },
  { wordId: 'c', kind: 'review' },
];

describe('sesión de estudio', () => {
  it('empieza en el primer elemento de la cola', () => {
    expect(currentItem(startSession(items))).toEqual(items[0]);
  });

  it('una calificación «bien» quita la palabra de la cola', () => {
    const s = completeItem(startSession(items), 'good');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c']);
  });

  it('una calificación «otra vez» devuelve la palabra al final de la cola', () => {
    const s = completeItem(startSession(items), 'again');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c', 'a']);
  });

  it('ADR-0023: «difícil» quita la palabra de la cola, pero no es un acierto a la primera', () => {
    let s = startSession(items);
    s = completeItem(s, 'hard');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c']);
    s = completeItem(s, 'good');
    s = completeItem(s, 'good');
    expect(summarizeSession(s, null)).toMatchObject({ reviewed: 3, firstTryCorrect: 2, done: true });
  });

  it('una palabra que se repite no suma aciertos a la primera', () => {
    let s = startSession(items);
    s = completeItem(s, 'again'); // a: falla
    s = completeItem(s, 'good'); // b: acierta a la primera
    s = completeItem(s, 'good'); // c: acierta a la primera
    s = completeItem(s, 'good'); // a (segundo intento): no cuenta como acierto a la primera
    expect(summarizeSession(s, null)).toMatchObject({
      reviewed: 3,
      newWords: 1,
      firstTryCorrect: 2,
      done: true,
    });
  });

  it('el resumen incluye el próximo repaso y no contiene la cola pendiente', () => {
    const s = completeItem(startSession([items[0] as QueueItem]), 'good');
    expect(summarizeSession(s, 123_456)).toEqual({
      reviewed: 1,
      newWords: 0,
      firstTryCorrect: 1,
      done: true,
      nextDueMs: 123_456,
    });
  });

  it('una sesión sin elementos está terminada y no tiene elemento actual', () => {
    const s = startSession([]);
    expect(currentItem(s)).toBeUndefined();
    expect(summarizeSession(s, null).done).toBe(true);
  });
});
