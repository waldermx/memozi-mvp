import { describe, expect, it } from 'vitest';
import { parseLearningStages, serializeLearningStages, withStageReached } from '../../../src/domain/learning-progress';

// Pedido n.º 29 (decisión del autor) y ADR-0034: la etapa alcanzada por una palabra nueva es avance.
describe('etapas alcanzadas por las palabras nuevas', () => {
  it('guarda la etapa alcanzada y la lee de vuelta', () => {
    const stages = withStageReached(new Map(), '八', 'contorno');
    expect(parseLearningStages(serializeLearningStages(stages)).get('八')).toBe('contorno');
  });

  it('avanza del contorno al lienzo en blanco', () => {
    const stages = withStageReached(withStageReached(new Map(), '八', 'contorno'), '八', 'lienzo');
    expect(stages.get('八')).toBe('lienzo');
  });

  it('nunca retrocede a una etapa con más ayuda', () => {
    const stages = withStageReached(withStageReached(new Map(), '八', 'lienzo'), '八', 'contorno');
    expect(stages.get('八')).toBe('lienzo');
  });

  it('un valor dañado o desconocido se trata como vacío', () => {
    expect(parseLearningStages(undefined).size).toBe(0);
    expect(parseLearningStages('no es json').size).toBe(0);
    expect(parseLearningStages('[1,2]').size).toBe(0);
    expect([...parseLearningStages('{"八":"contorno","人":"volando","大":3}')]).toEqual([['八', 'contorno']]);
  });
});
