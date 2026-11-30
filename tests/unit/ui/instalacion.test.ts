// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { escucharInstalacion } from '../../../src/ui/instalacion';

// Figura 2 y Wargo (2020, cap. 2): el aviso de instalación se guarda desde el arranque y se usa una vez.
describe('aviso de instalación', () => {
  const avisar = (prompt: () => Promise<void>): Event => {
    const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    window.dispatchEvent(evento);
    return evento;
  };

  it('sin aviso del navegador no hay instalación disponible', () => {
    expect(escucharInstalacion(window).disponible()).toBe(false);
  });

  it('guarda el aviso, evita la barra del navegador y lo muestra una sola vez', () => {
    const instalacion = escucharInstalacion(window);
    const prompt = vi.fn(() => Promise.resolve());
    const evento = avisar(prompt);
    expect(evento.defaultPrevented).toBe(true);
    expect(instalacion.disponible()).toBe(true);
    instalacion.instalar();
    instalacion.instalar();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(instalacion.disponible()).toBe(false);
  });

  it('después de instalar ya no se ofrece', () => {
    const instalacion = escucharInstalacion(window);
    avisar(() => Promise.resolve());
    window.dispatchEvent(new Event('appinstalled'));
    expect(instalacion.disponible()).toBe(false);
  });
});
