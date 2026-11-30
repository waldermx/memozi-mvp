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

  it('una sesión sin palabras terminadas no produce registro', () => {
    expect(sessionRecordOf(startSession([{ wordId: 'a', kind: 'review' }]), { id: 's', startedAtMs: 1, endedAtMs: 2 })).toBeNull();
  });
});
