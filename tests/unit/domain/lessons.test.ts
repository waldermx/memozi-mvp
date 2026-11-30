import { describe, expect, it } from 'vitest';
import { groupByLesson } from '../../../src/domain/lessons';

// HU-01 y Tabla 15, criterio 2: «Muestra las palabras organizadas en lecciones» (prueba unitaria
// de la agrupación). Las lecciones se numeran dentro de cada nivel (RF-15).
describe('agrupación por lección (HU-01, Tabla 15)', () => {
  const w = (id: string, level: 1 | 2 | 3, lesson: number) => ({ id, level, lesson });

  it('agrupa por nivel y lección, en orden, conservando el orden de las palabras', () => {
    const groups = groupByLesson([w('c', 1, 2), w('a', 1, 1), w('x', 2, 1), w('b', 1, 1)]);
    expect(groups.map((g) => [g.level, g.lesson, g.words.map((x) => x.id)])).toEqual([
      [1, 1, ['a', 'b']],
      [1, 2, ['c']],
      [2, 1, ['x']],
    ]);
  });

  it('sin palabras no hay lecciones', () => {
    expect(groupByLesson([])).toEqual([]);
  });
});
