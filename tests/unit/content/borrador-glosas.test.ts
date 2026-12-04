import { describe, expect, it } from 'vitest';
import { parsearRespuesta } from '../../../content/scripts/borrador-glosas';

// ADR-0037: la respuesta del modelo se valida antes de escribir la tabla; un lote con errores se
// vuelve a pedir, así que nunca entra a content/data/ una glosa incompleta o mal formada.
describe('parsearRespuesta (ADR-0037)', () => {
  const esperados = [
    { numero: 1, lecturas: 1 },
    { numero: 2, lecturas: 2 },
  ];

  it('lee una línea por palabra con la lectura elegida y la glosa sin punto final', () => {
    const { glosas, errores } = parsearRespuesta('1|1|amor (romántico)\n\n2|2|tocar (un instrumento).\n', esperados);
    expect(errores).toEqual([]);
    expect(glosas).toEqual([
      { numero: 1, lectura: 1, texto: 'amor (romántico)' },
      { numero: 2, lectura: 2, texto: 'tocar (un instrumento)' },
    ]);
  });

  it('informa de las palabras que faltan, las repetidas y las lecturas fuera de rango', () => {
    expect(parsearRespuesta('1|1|amor', esperados).errores).toEqual(['2: falta en la respuesta']);
    expect(parsearRespuesta('1|1|amor\n1|1|amor\n2|1|x', esperados).errores).toContain('1: repetido');
    expect(parsearRespuesta('1|2|amor\n2|1|x', esperados).errores).toContain('1: lectura fuera de rango (2)');
  });

  it('rechaza líneas con más campos (una glosa con «|») y glosas vacías', () => {
    expect(parsearRespuesta('1|1|a|b\n2|1|x', esperados).errores[0]).toMatch(/mal formada/);
    expect(parsearRespuesta('1|1| \n2|1|x', esperados).errores[0]).toMatch(/1: glosa vacía/);
  });
});
