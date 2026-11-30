// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { etiquetaEtapa } from '../../../src/ui/sesion';

// ADR-0018 y ADR-0021: el repaso solo se escribe «de memoria» en el lienzo en blanco.
describe('rótulo de la etapa (ADR-0018)', () => {
  it('una palabra nueva usa el nombre de cada etapa', () => {
    expect(etiquetaEtapa('guia', 'new')).toBe('Trazos guía');
    expect(etiquetaEtapa('contorno', 'new')).toBe('Contorno');
    expect(etiquetaEtapa('lienzo', 'new')).toBe('En blanco');
  });

  it('el repaso llama «De memoria» solo al lienzo en blanco', () => {
    expect(etiquetaEtapa('lienzo', 'review')).toBe('De memoria');
    // Reaprendizaje tras un fallo: la etapa conserva su nombre para no confundirse con la evaluada.
    expect(etiquetaEtapa('contorno', 'review')).toBe('Contorno');
  });
});
