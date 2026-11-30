import { describe, expect, it } from 'vitest';
import { groupByLesson, newWordOrder, prioritize } from '../../../src/domain/lessons';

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

// ADR-0028, regla 2: el punto de partida es el nivel del que salen las palabras nuevas, como un mazo.
describe('orden de las palabras nuevas por nivel (ADR-0028)', () => {
  const w = (id: string, level: 1 | 2 | 3, lesson: number) => ({ id, level, lesson });
  const catalogo = [w('a1', 1, 1), w('a2', 1, 2), w('b1', 2, 1), w('b2', 2, 2), w('c1', 3, 1)];

  it('con HSK 1, el orden del catálogo', () => {
    expect(newWordOrder(catalogo, 1)).toEqual(['a1', 'a2', 'b1', 'b2', 'c1']);
  });

  it('con HSK 2, primero su nivel, luego los superiores y al final los inferiores', () => {
    expect(newWordOrder(catalogo, 2)).toEqual(['b1', 'b2', 'c1', 'a1', 'a2']);
  });

  it('con HSK 3, primero HSK 3 y después HSK 1 y 2: nunca faltan palabras nuevas', () => {
    expect(newWordOrder(catalogo, 3)).toEqual(['c1', 'a1', 'a2', 'b1', 'b2']);
  });

  it('conserva el orden de lección dentro de cada nivel aunque el catálogo venga desordenado', () => {
    expect(newWordOrder([w('b2', 2, 2), w('a1', 1, 1), w('b1', 2, 1)], 2)).toEqual(['b1', 'b2', 'a1']);
  });
});

// Tabla 7 y ADR-0032: «agregar a mi estudio» pone la palabra al frente de las nuevas.
describe('palabras agregadas a mi estudio (ADR-0032)', () => {
  it('pasan al frente, en el orden en que se agregaron', () => {
    expect(prioritize(['a', 'b', 'c', 'd'], ['d', 'b'])).toEqual(['d', 'b', 'a', 'c']);
  });

  it('ignora las que ya no están entre las nuevas', () => {
    expect(prioritize(['a', 'b'], ['x', 'b'])).toEqual(['b', 'a']);
  });
});
