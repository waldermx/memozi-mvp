// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { montarMensajes } from '../../../src/ui/mensajes';

// ADR-0022: una sola región fija role=status; los mensajes solo cambian su texto.
describe('región de mensajes (ADR-0022)', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  const region = (): HTMLElement | null => document.body.querySelector<HTMLElement>('.mz-mensajes');

  it('monta una sola región role=status, vacía y fuera de #app', () => {
    const app = document.createElement('div');
    document.body.append(app);
    montarMensajes();
    const mensajes = document.body.querySelectorAll('[role="status"]');
    expect(mensajes).toHaveLength(1);
    expect(region()?.getAttribute('role')).toBe('status');
    expect(app.querySelector('.mz-mensajes')).toBeNull();
    expect(region()?.textContent).toBe('');
  });

  it('cambia el texto sobre la misma región y lo retira con null', () => {
    const { mostrar } = montarMensajes();
    const original = region();
    mostrar('Cambio guardado. Se aplica a la siguiente sesión.');
    expect(region()).toBe(original);
    expect(original?.textContent).toBe('Cambio guardado. Se aplica a la siguiente sesión.');
    mostrar('Ese trazo no coincide. Inténtalo otra vez.');
    expect(original?.textContent).toBe('Ese trazo no coincide. Inténtalo otra vez.');
    mostrar(null);
    expect(original?.textContent).toBe('');
    expect(document.body.querySelectorAll('[role="status"]')).toHaveLength(1);
  });

  it('no vuelve a escribir el mismo texto (el lector de pantalla no lo repite)', () => {
    const { mostrar } = montarMensajes();
    mostrar('Ese trazo no coincide. Inténtalo otra vez.');
    const texto = (): ChildNode | null | undefined => region()?.querySelector('.mz-mensajes__texto')?.firstChild;
    const nodo = texto();
    mostrar('Ese trazo no coincide. Inténtalo otra vez.');
    expect(texto()).toBe(nodo);
  });

  it('retira solo los mensajes con duración', () => {
    vi.useFakeTimers();
    const { mostrar } = montarMensajes();
    mostrar('Respaldo importado.', { duracionMs: 6000 });
    vi.advanceTimersByTime(5999);
    expect(region()?.textContent).toBe('Respaldo importado.');
    vi.advanceTimersByTime(1);
    expect(region()?.textContent).toBe('');
  });

  it('un mensaje nuevo cancela la retirada del anterior', () => {
    vi.useFakeTimers();
    const { mostrar } = montarMensajes();
    mostrar('Respaldo importado.', { duracionMs: 6000 });
    vi.advanceTimersByTime(3000);
    mostrar('Ese trazo no coincide. Inténtalo otra vez.');
    vi.advanceTimersByTime(6000);
    expect(region()?.textContent).toBe('Ese trazo no coincide. Inténtalo otra vez.');
  });

  // HU-02 y guía de estilo: un aviso es ámbar con ícono, nunca rojo; una confirmación es neutra.
  it('un aviso lleva tono ámbar e ícono; una confirmación no', () => {
    const { mostrar } = montarMensajes();
    mostrar('Ese trazo no coincide. Inténtalo otra vez.', { aviso: true });
    expect(region()?.dataset['tono']).toBe('aviso');
    expect(region()?.querySelector('svg.mz-icono[aria-hidden="true"]')).not.toBeNull();
    mostrar('Cambio guardado. Se aplica a la siguiente sesión.', { duracionMs: 6000 });
    expect(region()?.dataset['tono']).toBe('info');
  });

  // WCAG 2.2.1: un error no se va solo; se queda hasta la siguiente acción o pantalla.
  it('un aviso no se retira con el tiempo', () => {
    vi.useFakeTimers();
    const { mostrar } = montarMensajes();
    mostrar('El archivo no es un respaldo de MemoZi.', { aviso: true });
    vi.advanceTimersByTime(60_000);
    expect(region()?.textContent).toBe('El archivo no es un respaldo de MemoZi.');
  });

  // El mensaje se mide contra la fila de herramientas: arriba de ella si se ve, al borde si no.
  const apartado = (): string => document.documentElement.style.getPropertyValue('--mz-mensajes-abajo');
  const elementoEn = (top: number): HTMLElement => {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ top, bottom: top + 94, height: 94, left: 0, right: 320, width: 320, x: 0, y: top, toJSON: () => ({}) });
    document.body.append(el);
    return el;
  };

  it('deja el mensaje arriba del elemento que no debe tapar', () => {
    const { apartarDe } = montarMensajes();
    const alto = window.innerHeight;
    apartarDe(elementoEn(alto - 200));
    expect(apartado()).toBe(`${String(200 + 16)}px`);
  });

  it('baja el mensaje al borde si el elemento queda bajo el pliegue', () => {
    const { apartarDe } = montarMensajes();
    apartarDe(elementoEn(window.innerHeight + 40));
    expect(apartado()).toBe('16px');
  });

  it('quita la reserva al salir de la pantalla de la sesión', () => {
    const { apartarDe } = montarMensajes();
    apartarDe(elementoEn(200));
    expect(apartado()).not.toBe('');
    apartarDe(null);
    expect(apartado()).toBe('');
  });
});
