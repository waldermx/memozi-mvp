import { describe, expect, it } from 'vitest';
import type { CardState } from '../../../src/domain/card';
import { filterDictionary, nextReviewOf, wordStatusOf, wordsContaining } from '../../../src/domain/word-status';

const DAY = 86_400_000;
const NOW = Date.parse('2026-11-30T15:00:00Z');
const mexico = (): number => -360;
const card = (wordId: string, stage: CardState['stage'], dueMs = NOW + DAY): CardState => ({
  wordId, stage, stability: 4, difficulty: 5, dueMs, lastReviewMs: NOW - DAY, reps: 2, lapses: 0, scheduledDays: 1, learningSteps: 0, helpStage: 'lienzo',
});

describe('estado de una palabra en el diccionario (HU-01, Penpot «Casilla del diccionario»)', () => {
  it('sin tarjeta es nueva; en aprendizaje o reaprendizaje, aprendiendo; en repaso, aprendida (como Avances, HU-09)', () => {
    expect(wordStatusOf(undefined)).toBe('nuevo');
    expect(wordStatusOf(card('a', 'learning'))).toBe('aprendiendo');
    expect(wordStatusOf(card('a', 'relearning'))).toBe('aprendiendo');
    expect(wordStatusOf(card('a', 'new'))).toBe('aprendiendo');
    expect(wordStatusOf(card('a', 'review'))).toBe('aprendido');
  });
});

describe('filtros del diccionario (Penpot: HSK 1, 2, 3 y estado)', () => {
  const words = [
    { id: '一', level: 1 as const },
    { id: '二', level: 1 as const },
    { id: '吧', level: 2 as const },
    { id: '啊', level: 3 as const },
  ];
  const status = (id: string): 'nuevo' | 'aprendiendo' | 'aprendido' => (id === '一' ? 'aprendido' : id === '吧' ? 'aprendiendo' : 'nuevo');

  it('sin filtros devuelve todo', () => {
    expect(filterDictionary(words, { levels: [], statuses: [] }, status).map((w) => w.id)).toEqual(['一', '二', '吧', '啊']);
  });

  it('dentro de un grupo los filtros se suman; entre grupos se combinan', () => {
    expect(filterDictionary(words, { levels: [1, 2], statuses: [] }, status).map((w) => w.id)).toEqual(['一', '二', '吧']);
    expect(filterDictionary(words, { levels: [1], statuses: ['nuevo'] }, status).map((w) => w.id)).toEqual(['二']);
    expect(filterDictionary(words, { levels: [], statuses: ['aprendido', 'aprendiendo'] }, status).map((w) => w.id)).toEqual(['一', '吧']);
  });
});

describe('próximo repaso en la ficha (HU-10)', () => {
  it('sin tarjeta no hay próximo repaso', () => {
    expect(nextReviewOf(undefined, NOW, mexico)).toEqual({ kind: 'sin-estudiar' });
  });

  it('cuenta días de calendario local, no bloques de 24 h (ADR-0017)', () => {
    // 09:00 en México; vence mañana a las 01:00 locales: es «mañana», aunque falten 16 h.
    expect(nextReviewOf(card('a', 'review', NOW + 16 * 3_600_000), NOW, mexico)).toEqual({ kind: 'dias', dias: 1 });
    expect(nextReviewOf(card('a', 'review', NOW + 4 * DAY), NOW, mexico)).toEqual({ kind: 'dias', dias: 4 });
  });

  it('si ya vence hoy o está atrasada, toca hoy', () => {
    expect(nextReviewOf(card('a', 'review', NOW + 3_600_000), NOW, mexico)).toEqual({ kind: 'dias', dias: 0 });
    expect(nextReviewOf(card('a', 'review', NOW - 3 * DAY), NOW, mexico)).toEqual({ kind: 'dias', dias: 0 });
  });

  it('una tarjeta estudiada hoy con intervalo de minutos muestra mañana', () => {
    expect(nextReviewOf({ ...card('a', 'learning', NOW + 60_000), lastReviewMs: NOW }, NOW, mexico)).toEqual({ kind: 'dias', dias: 1 });
  });
});

describe('palabras que contienen el carácter (Penpot, ficha «Palabras»)', () => {
  it('devuelve las otras palabras con ese carácter, en el orden del catálogo', () => {
    const words = [{ id: '永' }, { id: '永远' }, { id: '远' }, { id: '永久' }];
    expect(wordsContaining(words, '永', '永').map((w) => w.id)).toEqual(['永远', '永久']);
    expect(wordsContaining(words, '远', '远').map((w) => w.id)).toEqual(['永远']);
  });
});
