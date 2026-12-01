import { describe, expect, it } from 'vitest';
import { groupByLesson, newWordQueue } from '../../../src/domain/lessons';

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

// ADR-0042 (revoca la regla 2 del ADR-0028): las nuevas salen de las agregadas y de los niveles en
// práctica; un nivel que no está en práctica no aporta palabras nuevas.
describe('cola de palabras nuevas (ADR-0042)', () => {
  const w = (id: string, level: 1 | 2 | 3, lesson: number) => ({ id, level, lesson });
  const catalogo = [w('a1', 1, 1), w('a2', 1, 2), w('b1', 2, 1), w('b2', 2, 2), w('c1', 3, 1)];
  const cola = (levels: number[], added: string[] = [], inProgress: string[] = []) => newWordQueue({ words: catalogo, levels, added, inProgress });

  it('con HSK 1, solo las de HSK 1, por lección', () => {
    expect(cola([1])).toEqual(['a1', 'a2']);
  });

  it('con HSK 1 y 3, del nivel menor al mayor; HSK 2 no aporta nuevas', () => {
    expect(cola([3, 1])).toEqual(['a1', 'a2', 'c1']);
  });

  it('sin niveles en práctica no hay nuevas, salvo las agregadas', () => {
    expect(cola([])).toEqual([]);
    expect(cola([], ['b2'])).toEqual(['b2']);
  });

  it('las agregadas van primero, en el orden en que se agregaron, aunque su nivel no esté en práctica', () => {
    expect(cola([1], ['c1', 'a2'])).toEqual(['c1', 'a2', 'a1']);
  });

  it('antes aún, las que ya pasaron alguna etapa (ADR-0034), sin repetir ninguna', () => {
    expect(cola([1], ['c1'], ['b1', 'c1'])).toEqual(['b1', 'c1', 'a1', 'a2']);
  });

  it('ignora las agregadas que ya no están en el catálogo', () => {
    expect(cola([1], ['x', 'b1'])).toEqual(['b1', 'a1', 'a2']);
  });

  it('conserva el orden de lección dentro de cada nivel aunque el catálogo venga desordenado', () => {
    const desordenado = [w('b2', 2, 2), w('a1', 1, 1), w('b1', 2, 1)];
    expect(newWordQueue({ words: desordenado, levels: [2, 1], added: [], inProgress: [] })).toEqual(['a1', 'b1', 'b2']);
  });
});
