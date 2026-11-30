import { describe, expect, it } from 'vitest';
import { helpStageOf, nextStage, stagesFrom, startingStage } from '../../../src/domain/help-stage';

// RF-04 y HU-02: la ayuda se retira por etapas (guía, contorno, lienzo en blanco).
// Tabla 9: la tarjeta guarda su etapa de ayuda y se recalcula desde los repasos (ADR-0018).
describe('etapa de ayuda (RF-04, Tabla 9, ADR-0018)', () => {
  it('una palabra sin repasos empieza con trazos de guía', () => {
    expect(helpStageOf([])).toBe('guia');
  });

  it('una palabra empezada que nunca se escribió bien de memoria retoma en el contorno', () => {
    expect(helpStageOf([{ grade: 'again' }, { grade: 'again' }])).toBe('contorno');
  });

  it('una palabra que ya se escribió bien de memoria se practica en el lienzo en blanco', () => {
    expect(helpStageOf([{ grade: 'again' }, { grade: 'good' }, { grade: 'again' }])).toBe('lienzo');
  });

  it('ADR-0023: «difícil» también es escribir de memoria, así que pasa al lienzo en blanco', () => {
    expect(helpStageOf([{ grade: 'again' }, { grade: 'hard' }])).toBe('lienzo');
  });

  it('las etapas se recorren desde la de la tarjeta hasta el lienzo en blanco', () => {
    expect(stagesFrom('guia')).toEqual(['guia', 'contorno', 'lienzo']);
    expect(stagesFrom('contorno')).toEqual(['contorno', 'lienzo']);
    expect(stagesFrom('lienzo')).toEqual(['lienzo']);
  });

  it('ADR-0024: cada etapa tiene una siguiente, salvo el lienzo en blanco', () => {
    expect(nextStage('guia')).toBe('contorno');
    expect(nextStage('contorno')).toBe('lienzo');
    expect(nextStage('lienzo')).toBeNull();
  });

  it('la cola indica la etapa: nueva → guía; repaso → siempre en blanco (§3.4)', () => {
    expect(startingStage({ wordId: 'a', kind: 'new' })).toBe('guia');
    // §3.4: el repaso se escribe de memoria, aunque la tarjeta nunca se haya escrito bien (revisión del autor).
    expect(startingStage({ wordId: 'a', kind: 'review', helpStage: 'contorno' })).toBe('lienzo');
    expect(startingStage({ wordId: 'a', kind: 'review' })).toBe('lienzo');
  });
});
