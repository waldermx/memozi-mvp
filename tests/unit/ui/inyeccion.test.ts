// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { contenidoDiccionario, fichaSesionView } from '../../../src/ui/diccionario';
import { summaryView } from '../../../src/ui/views';

// RNF-11: «las definiciones se insertan como texto». Un paquete de contenido o un respaldo alterado
// no deben poder inyectar marcado ni código en la interfaz.
const MALICIOSO = '<img src=x onerror="window.__inyectado=1"><script>window.__inyectado=1</script>';
const palabra = { id: 'x', number: 1, level: 1 as const, lesson: 1, simplified: MALICIOSO, pinyin: MALICIOSO, characters: ['x'], definition: MALICIOSO };

function sinMarcado(el: HTMLElement): void {
  expect(el.querySelector('img, script')).toBeNull();
  expect(el.textContent).toContain(MALICIOSO);
}

describe('inyección de marcado (RNF-11)', () => {
  it('el diccionario pinta la palabra como texto', () => {
    const [seccion] = contenidoDiccionario({ lecciones: [{ titulo: MALICIOSO, palabras: [{ palabra, estado: 'nuevo' }] }], busqueda: '', onAbrir: () => undefined });
    expect(seccion).toBeDefined();
    if (seccion !== undefined) {
      sinMarcado(seccion);
    }
  });

  it('la ficha de la sesión pinta la definición como texto', () => {
    sinMarcado(fichaSesionView({ palabra, piezas: [], proximo: { kind: 'sin-estudiar' }, relacionadas: [], onVerTrazos: () => undefined, onVolver: () => undefined, onAbrir: () => undefined }).view);
  });

  it('el resumen pinta las palabras nuevas como texto', () => {
    sinMarcado(summaryView({ reviewed: 0, newWords: 1, firstTryCorrect: 0, nuevas: [palabra], proximo: null, onVolver: () => undefined }));
  });
});
