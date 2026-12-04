import { describe, expect, it } from 'vitest';
import { completeItem, startSession } from '../../../src/domain/session';
import { sessionRecordOf } from '../../../src/domain/session-record';

// Tabla 9, Sesión: «Inicio, fin, palabras nuevas y repasos. Se usa para el resumen y los avances».
describe('registro de la sesión (Tabla 9)', () => {
  it('guarda inicio, fin, palabras nuevas y repasadas por separado', () => {
    let s = startSession([
      { wordId: 'a', kind: 'review' },
      { wordId: 'n', kind: 'new' },
    ]);
    s = completeItem(s, 'good');
    s = completeItem(s, 'again');
    s = completeItem(s, 'good');
    const record = sessionRecordOf(s, { id: 's1', startedAtMs: 100, endedAtMs: 900 });
    expect(record).toEqual({
      id: 's1',
      startedAtMs: 100,
      endedAtMs: 900,
      newWordIds: ['n'],
      reviewedWordIds: ['a'],
      attempts: 3,
      firstTryCorrect: 1,
    });
  });

  it('ADR-0023: una palabra «difícil» a la primera no cuenta como acierto a la primera', () => {
    const s = completeItem(startSession([{ wordId: 'a', kind: 'review' }]), 'hard');
    expect(sessionRecordOf(s, { id: 's', startedAtMs: 1, endedAtMs: 2 })).toMatchObject({ reviewedWordIds: ['a'], firstTryCorrect: 0 });
  });

  it('una sesión sin palabras terminadas no produce registro', () => {
    expect(sessionRecordOf(startSession([{ wordId: 'a', kind: 'review' }]), { id: 's', startedAtMs: 1, endedAtMs: 2 })).toBeNull();
  });

  it('cuenta solo el primer intento sin errores ni pistas aunque ambos tengan «excelente»', () => {
    let s = startSession([{ wordId: 'a', kind: 'review' }, { wordId: 'b', kind: 'review' }]);
    s = completeItem(s, 'easy', undefined, true);
    s = completeItem(s, 'easy', undefined, false);
    expect(sessionRecordOf(s, { id: 's', startedAtMs: 1, endedAtMs: 2 })?.firstTryCorrect).toBe(1);
  });
});
