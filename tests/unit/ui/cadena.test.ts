// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { encadenar, type Animacion } from '../../../src/ui/escritura/cadena';

// Pedido n.º 1: en las palabras de dos o más caracteres, la animación del orden muestra los
// caracteres uno por uno, no todos a la vez.
describe('animaciones en cadena (pedido n.º 1)', () => {
  const registro = (): { hechos: string[]; fines: (() => void)[]; paso: (nombre: string) => Animacion } => {
    const hechos: string[] = [];
    const fines: (() => void)[] = [];
    return {
      hechos,
      fines,
      paso: (nombre) => ({
        ocultar: () => { hechos.push(`ocultar ${nombre}`); },
        animar: (listo) => { hechos.push(`animar ${nombre}`); fines.push(listo); },
      }),
    };
  };

  it('cada animación empieza cuando termina la anterior', () => {
    const { hechos, fines, paso } = registro();
    const animar = encadenar([paso('爸1'), paso('爸2'), paso('爸3')]);
    animar();
    expect(hechos.filter((h) => h.startsWith('animar'))).toEqual(['animar 爸1']);
    fines[0]?.();
    expect(hechos.filter((h) => h.startsWith('animar'))).toEqual(['animar 爸1', 'animar 爸2']);
    fines[1]?.();
    fines[2]?.();
    expect(hechos.filter((h) => h.startsWith('animar'))).toEqual(['animar 爸1', 'animar 爸2', 'animar 爸3']);
  });

  // Pedido del autor al cerrar el sprint 5: primero se despintan todos los caracteres y después se
  // dibujan uno por uno, de izquierda a derecha. Alternativa descartada: despintar cada carácter
  // solo cuando le toca, mientras los demás siguen pintados.
  it('al empezar despinta todos los caracteres antes de dibujar el primero', () => {
    const { hechos, paso } = registro();
    encadenar([paso('爸1'), paso('爸2')])();
    expect(hechos).toEqual(['ocultar 爸1', 'ocultar 爸2', 'animar 爸1']);
  });

  it('volver a pedirla mientras corre no la duplica; al terminar se puede repetir', () => {
    const { hechos, fines, paso } = registro();
    const animar = encadenar([paso('a')]);
    animar();
    animar();
    expect(hechos).toEqual(['ocultar a', 'animar a']);
    fines[0]?.();
    animar();
    expect(hechos).toEqual(['ocultar a', 'animar a', 'ocultar a', 'animar a']);
  });
});
