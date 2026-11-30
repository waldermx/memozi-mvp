// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { encadenar } from '../../../src/ui/escritura/cadena';

// Pedido n.º 1: en las palabras de dos o más caracteres, la animación del orden muestra los
// caracteres uno por uno, no todos a la vez.
describe('animaciones en cadena (pedido n.º 1)', () => {
  it('cada animación empieza cuando termina la anterior', () => {
    const hechos: string[] = [];
    const fines: (() => void)[] = [];
    const paso = (nombre: string) => (listo: () => void): void => {
      hechos.push(nombre);
      fines.push(listo);
    };
    const animar = encadenar([paso('爸1'), paso('爸2'), paso('爸3')]);
    animar();
    expect(hechos).toEqual(['爸1']);
    fines[0]?.();
    expect(hechos).toEqual(['爸1', '爸2']);
    fines[1]?.();
    fines[2]?.();
    expect(hechos).toEqual(['爸1', '爸2', '爸3']);
  });

  it('volver a pedirla mientras corre no la duplica; al terminar se puede repetir', () => {
    const hechos: string[] = [];
    let fin: () => void = () => undefined;
    const animar = encadenar([(listo) => { hechos.push('a'); fin = listo; }]);
    animar();
    animar();
    expect(hechos).toEqual(['a']);
    fin();
    animar();
    expect(hechos).toEqual(['a', 'a']);
  });
});
