// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { conectarHistorial, crearAtras } from '../../../src/ui/atras';

// Pedido n.º 12 y HU-13 (ADR-0033): Atrás hace lo que «Volver» o la X de la pantalla, cierra el
// diálogo abierto y solo sale de la app desde Inicio.
describe('botón Atrás del sistema', () => {
  it('ejecuta la acción de la pantalla actual', () => {
    const atras = crearAtras(document);
    const volver = vi.fn();
    atras.fijar(volver);
    expect(atras.pulsar()).toBe(true);
    expect(volver).toHaveBeenCalledOnce();
  });

  it('sin acción (Inicio) toca salir de la app', () => {
    const atras = crearAtras(document);
    atras.fijar(() => undefined);
    atras.fijar(null);
    expect(atras.pulsar()).toBe(false);
  });

  it('con un diálogo abierto, lo cierra sin ejecutar la acción de la pantalla', () => {
    const atras = crearAtras(document);
    const volver = vi.fn();
    atras.fijar(volver);
    const dialogo = document.createElement('dialog');
    dialogo.setAttribute('open', '');
    document.body.append(dialogo);
    // jsdom no implementa HTMLDialogElement.close.
    const cerrar = vi.fn(() => { dialogo.removeAttribute('open'); });
    Object.defineProperty(dialogo, 'close', { value: cerrar });
    expect(atras.pulsar()).toBe(true);
    expect(cerrar).toHaveBeenCalledOnce();
    expect(volver).not.toHaveBeenCalled();
    dialogo.remove();
  });
});

// En el navegador (PWA instalada en Android), Atrás llega como popstate.
describe('Atrás en el historial del navegador', () => {
  it('deja una entrada propia tras el primer toque, la repone tras atrapar Atrás y deja salir desde Inicio', () => {
    const atras = crearAtras(document);
    const volver = vi.fn();
    const push = vi.spyOn(window.history, 'pushState');
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);
    conectarHistorial(atras, window);
    // Chrome y Firefox se saltan al volver las entradas sin interacción del usuario.
    expect(push).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('pointerdown'));
    window.dispatchEvent(new Event('keydown'));
    expect(push).toHaveBeenCalledTimes(1);

    atras.fijar(volver);
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(volver).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledTimes(2);

    atras.fijar(null);
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(back).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledTimes(2);
  });
});
