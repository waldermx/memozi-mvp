import { describe, expect, it } from 'vitest';
import { canvasTools } from '../../../src/domain/canvas-tools';

// ADR-0025 (sustituye las reglas 3 a 5 del ADR-0021), pedidos n.º 4 a 8 del autor: Ver trazos solo
// con ayuda a la vista, Pista, Diccionario; sin Deshacer ni Pinyin. Audio llega con HU-18.
describe('herramientas del lienzo (ADR-0025)', () => {
  it('en la guía: Ver trazos y Diccionario; la guía ya marca el siguiente trazo, así que no hay Pista', () => {
    expect(canvasTools('guia', { practice: false })).toEqual([{ tool: 'verTrazos' }, { tool: 'diccionario', confirm: false }]);
  });

  it('en el contorno: Ver trazos, Pista y Diccionario, sin confirmar porque no se califica', () => {
    expect(canvasTools('contorno', { practice: false })).toEqual([{ tool: 'verTrazos' }, { tool: 'pista' }, { tool: 'diccionario', confirm: false }]);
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
});
