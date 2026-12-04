import { describe, expect, it } from 'vitest';
import { advanceStage, completeItem, repeatStage, currentItem, INTERLEAVE_GAP, remainingWords, sessionProgress, startSession, summarizeSession } from '../../../src/domain/session';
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
    expect(currentItem(startSession(items))).toEqual({ ...items[0], helpStage: 'lienzo' });
  });

  it('una calificación «bien» quita la palabra de la cola', () => {
    const s = completeItem(startSession(items), 'good');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c']);
  });

  it('una calificación «otra vez» devuelve la palabra al final de la cola', () => {
    const s = completeItem(startSession(items), 'again');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c', 'a']);
  });

  it('§3.4: un repaso con «otra vez» vuelve en blanco, nunca con el contorno', () => {
    const s = completeItem(startSession([{ wordId: 'a', kind: 'review' }]), 'again', 'contorno');
    expect(currentItem(s)).toEqual({ wordId: 'a', kind: 'review', helpStage: 'lienzo' });
  });

  it('ADR-0018: una palabra nueva con «otra vez» vuelve con la etapa de su tarjeta recalculada', () => {
    const s = completeItem(startSession([{ wordId: 'a', kind: 'new', helpStage: 'lienzo' }]), 'again', 'contorno');
    expect(currentItem(s)).toEqual({ wordId: 'a', kind: 'new', helpStage: 'contorno' });
  });

  it('ADR-0023: «difícil» quita la palabra de la cola, pero no es un acierto a la primera', () => {
    let s = startSession(items);
    s = completeItem(s, 'hard');
    expect(s.queue.map((i) => i.wordId)).toEqual(['b', 'c']);
    s = completeItem(s, 'good');
    s = completeItem(s, 'good');
    expect(summarizeSession(s, null)).toMatchObject({ reviewed: 2, newWords: 1, firstTryCorrect: 2, done: true });
  });

  it('una palabra que se repite no suma aciertos a la primera', () => {
    let s = startSession(items);
    s = completeItem(s, 'again'); // a: falla
    s = completeItem(s, 'good'); // b: acierta a la primera
    s = completeItem(s, 'good'); // c: acierta a la primera
    s = completeItem(s, 'good'); // a (segundo intento): no cuenta como acierto a la primera
    // HU-07: las repasadas y las nuevas se cuentan por separado.
    expect(summarizeSession(s, null)).toMatchObject({
      reviewed: 2,
      newWords: 1,
      newWordIds: ['b'],
      firstTryCorrect: 2,
      done: true,
    });
  });

  it('distingue «excelente» con y sin errores en los aciertos a la primera', () => {
    let s = startSession(items);
    s = completeItem(s, 'easy', undefined, true);
    s = completeItem(s, 'easy', undefined, false);
    s = completeItem(s, 'good', undefined, false);
    expect(summarizeSession(s, null).firstTryCorrect).toBe(1);
  });

  it('el resumen incluye el próximo repaso y no contiene la cola pendiente', () => {
    const s = completeItem(startSession([items[0] as QueueItem]), 'good');
    expect(summarizeSession(s, 123_456)).toEqual({
      reviewed: 1,
      newWords: 0,
      newWordIds: [],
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

// Propuesta n.º 14 y ADR-0024: cada etapa es un turno; la palabra vuelve detrás de otras para no
// escribir el mismo carácter tres o cuatro veces seguidas.
describe('cola intercalada (ADR-0024)', () => {
  const palabras = (ids: string): QueueItem[] => ids.split('').map((id) => ({ wordId: id, kind: 'new' }));

  it('cada elemento de la cola lleva la etapa con la que empieza', () => {
    const s = startSession([{ wordId: 'a', kind: 'new' }, { wordId: 'b', kind: 'review' }, { wordId: 'c', kind: 'review', helpStage: 'contorno' }]);
    // §3.4: un repaso empieza siempre en blanco, aunque su tarjeta guarde otra etapa.
    expect(s.queue.map((i) => i.helpStage)).toEqual(['guia', 'lienzo', 'lienzo']);
  });

  it('al terminar la guía, la palabra vuelve con el contorno tres turnos más atrás', () => {
    expect(INTERLEAVE_GAP).toBe(3);
    const s = advanceStage(startSession(palabras('abcde')));
    expect(s.queue.map((i) => `${i.wordId}:${i.helpStage}`)).toEqual(['b:guia', 'c:guia', 'd:guia', 'a:contorno', 'e:guia']);
  });

  it('si quedan menos de tres palabras, la etapa siguiente va al final', () => {
    const s = advanceStage(startSession(palabras('ab')));
    expect(s.queue.map((i) => `${i.wordId}:${i.helpStage}`)).toEqual(['b:guia', 'a:contorno']);
  });

  it('con una sola palabra en la sesión, sus etapas se repiten seguidas', () => {
    let s = advanceStage(startSession(palabras('a')));
    expect(currentItem(s)?.helpStage).toBe('contorno');
    s = advanceStage(s);
    expect(currentItem(s)?.helpStage).toBe('lienzo');
  });

  it('las etapas sin calificar no dejan registro; solo el lienzo en blanco se califica', () => {
    let s = startSession(palabras('a'));
    s = advanceStage(advanceStage(s));
    expect(s.log).toEqual([]);
    s = completeItem(s, 'good');
    expect(s.log).toEqual([{ wordId: 'a', kind: 'new', grade: 'good' }]);
    expect(s.queue).toEqual([]);
  });

  it('el lienzo en blanco no tiene etapa siguiente: avanzar no cambia la sesión', () => {
    const s = startSession([{ wordId: 'a', kind: 'review' }]);
    expect(advanceStage(s)).toBe(s);
  });

  it('el progreso cuenta turnos: los hechos y los que faltan según la etapa de cada palabra', () => {
    let s = startSession([{ wordId: 'a', kind: 'new' }, { wordId: 'b', kind: 'review' }]);
    expect(sessionProgress(s)).toEqual({ actual: 1, total: 4 });
    s = advanceStage(s);
    expect(sessionProgress(s)).toEqual({ actual: 2, total: 4 });
    s = completeItem(s, 'again');
    // «Otra vez» agrega el lienzo en blanco de b otra vez.
    expect(sessionProgress(s)).toEqual({ actual: 3, total: 5 });
  });
});

// Pedido n.º 12 del autor: al salir se avisa cuántas palabras faltan para terminar la sesión.
describe('palabras que faltan (pedido n.º 12)', () => {
  it('cuenta las palabras distintas que quedan, incluida la que está en curso', () => {
    const s = advanceStage(startSession([{ wordId: 'n', kind: 'new' }, { wordId: 'a', kind: 'review' }]));
    // La palabra nueva vuelve con el contorno: aparece dos veces en los turnos, pero es una palabra.
    expect(remainingWords(s)).toBe(2);
  });

  it('una palabra que sale «bien» ya no cuenta', () => {
    expect(remainingWords(completeItem(startSession(items), 'good'))).toBe(2);
  });

  it('sin palabras en la cola, no falta ninguna', () => {
    expect(remainingWords(startSession([]))).toBe(0);
  });
});

// Revisión del ADR-0025 por el autor (2026-11-30): ver la animación en la guía o el contorno no pasa
// la etapa; la palabra vuelve más adelante en la misma etapa y se escribe sin ver los trazos.
describe('repetir la etapa después de ver los trazos (ADR-0025)', () => {
  const palabras = (ids: string): QueueItem[] => ids.split('').map((id) => ({ wordId: id, kind: 'new' }));

  it('la palabra vuelve tres turnos más atrás en la misma etapa', () => {
    const s = repeatStage(startSession(palabras('abcde')));
    expect(s.queue.map((i) => `${i.wordId}:${i.helpStage}`)).toEqual(['b:guia', 'c:guia', 'd:guia', 'a:guia', 'e:guia']);
    expect(s.turnsDone).toBe(1);
    expect(s.log).toEqual([]);
  });

  it('desde el contorno vuelve al contorno, no a la guía ni al lienzo', () => {
    const s = repeatStage(advanceStage(startSession(palabras('a'))));
    expect(currentItem(s)?.helpStage).toBe('contorno');
  });

  it('el turno repetido suma uno a los ejercicios de la sesión', () => {
    const s = startSession(palabras('a'));
    expect(sessionProgress(s)).toEqual({ actual: 1, total: 3 });
    expect(sessionProgress(repeatStage(s))).toEqual({ actual: 2, total: 4 });
  });

  it('el lienzo en blanco se califica y no se repite así: la sesión no cambia', () => {
    const s = startSession([{ wordId: 'a', kind: 'review' }]);
    expect(repeatStage(s)).toBe(s);
  });
});
