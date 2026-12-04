import { describe, expect, it } from 'vitest';
import { canvasTools } from '../../../src/domain/canvas-tools';

// ADR-0025 (sustituye las reglas 3 a 5 del ADR-0021), pedidos n.º 4 a 8 del autor: Ver trazos solo
// con ayuda a la vista, Pista, Diccionario; sin Deshacer ni Pinyin. Audio llega con HU-18.
describe('herramientas del lienzo (ADR-0025)', () => {
  // Pedido n.º 28: la primera vez que se escribe la palabra (la guía), Ver trazos no avisa ni repite.
  it('en la guía: Ver trazos (sin aviso) y Diccionario; la guía ya marca el siguiente trazo, así que no hay Pista', () => {
    expect(canvasTools('guia', { practice: false })).toEqual([{ tool: 'verTrazos', confirm: false }, { tool: 'diccionario', confirm: false }]);
  });

  it('en el contorno: Ver trazos, Pista y Diccionario, sin confirmar porque no se califica', () => {
    expect(canvasTools('contorno', { practice: false })).toEqual([{ tool: 'verTrazos', confirm: true }, { tool: 'pista' }, { tool: 'diccionario', confirm: false }]);
  });

  it('pedido n.º 5: en el lienzo en blanco no hay Ver trazos; el Diccionario pide confirmación (ADR-0023)', () => {
    expect(canvasTools('lienzo', { practice: false })).toEqual([{ tool: 'pista' }, { tool: 'diccionario', confirm: true }]);
  });

  it('ADR-0015: al practicar desde la ficha no hay diccionario, porque se viene de él', () => {
    expect(canvasTools('lienzo', { practice: true })).toEqual([{ tool: 'pista' }]);
  });

  it('pedidos n.º 4 y 7: ninguna etapa ofrece Deshacer ni Pinyin', () => {
    const todas = (['guia', 'contorno', 'lienzo'] as const).flatMap((s) => canvasTools(s, { practice: false }).map((t) => t.tool));
    expect(todas).not.toContain('deshacer');
    expect(todas).not.toContain('pinyin');
  });

  // HU-18 y ADR-0029: con una voz local en chino y el ajuste Audio activado, todas las etapas
  // ofrecen Audio al final de la fila.
  it('con voz, Audio aparece en todas las etapas, también al practicar', () => {
    for (const stage of ['guia', 'contorno', 'lienzo'] as const) {
      expect(canvasTools(stage, { practice: false, audio: true }).at(-1)).toEqual({ tool: 'audio' });
    }
    expect(canvasTools('lienzo', { practice: true, audio: true })).toEqual([{ tool: 'pista' }, { tool: 'audio' }]);
  });

  // ADR-0029, alternativa descartada: el botón desactivado. HU-18: «si no la tiene, el botón no aparece».
  it('sin voz, Audio no aparece', () => {
    const todas = (['guia', 'contorno', 'lienzo'] as const).flatMap((s) => canvasTools(s, { practice: false, audio: false }).map((t) => t.tool));
    expect(todas).not.toContain('audio');
  });
});

// ADR-0044: «No me lo sé» solo en el lienzo en blanco de un repaso, al final de las herramientas.
describe('«No me lo sé» (ADR-0044)', () => {
  it('en el lienzo en blanco de un repaso va al final, después de Audio', () => {
    expect(canvasTools('lienzo', { practice: false, review: true, audio: true }).map((t) => t.tool)).toEqual(['pista', 'diccionario', 'audio', 'noLaSe']);
  });

  it('no aparece en una palabra nueva, en la guía, en el contorno ni al practicar desde la ficha', () => {
    expect(canvasTools('lienzo', { practice: false, review: false }).map((t) => t.tool)).not.toContain('noLaSe');
    expect(canvasTools('guia', { practice: false, review: true }).map((t) => t.tool)).not.toContain('noLaSe');
    expect(canvasTools('contorno', { practice: false, review: true }).map((t) => t.tool)).not.toContain('noLaSe');
    expect(canvasTools('lienzo', { practice: true, review: true }).map((t) => t.tool)).not.toContain('noLaSe');
  });
});
