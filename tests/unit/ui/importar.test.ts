// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { bienvenidaView, cuentaView, type OrigenImportar } from '../../../src/ui/views';

// Pedido n.º 34: en el APK, el WebView entrega con tamaño 0 algunos archivos elegidos con el campo de
// archivo (visto en el teléfono con un respaldo guardado en Descargas). Allí «Importar» es un botón que
// abre el selector propio de Android; en la PWA sigue el campo de archivo.
const cuenta = (importar: OrigenImportar): HTMLElement =>
  cuentaView({ avisoRespaldo: false, onExportar: () => undefined, importar, onAjustes: () => undefined, onAcerca: () => undefined });
const bienvenida = (importar: OrigenImportar): HTMLElement =>
  bienvenidaView({
    paso: 1,
    eleccion: { practiceLevels: [1], pace: 'estandar', theme: 'calma', mode: 'claro' },
    porDia: { relajado: 5, estandar: 10, intensivo: 15 },
    onElegir: () => undefined, onSiguiente: () => undefined, onAtras: () => undefined, onSaltar: () => undefined,
    importar,
  }).view;

describe.each([
  ['Cuenta', cuenta, 'Importar datos'],
  ['la bienvenida', bienvenida, 'Importar un respaldo'],
])('importar en %s', (_pantalla, pintar, texto) => {
  it('en la PWA es un campo de archivo que entrega el archivo elegido', () => {
    const onArchivo = vi.fn();
    const vista = pintar({ tipo: 'archivo', onArchivo });
    const campo = vista.querySelector<HTMLInputElement>('input[type="file"]');
    expect(campo).not.toBeNull();
    expect(campo?.closest('label')?.textContent).toContain(texto);
  });

  it('en el APK es un botón que abre el selector de Android, sin campo de archivo', () => {
    const onPulsar = vi.fn();
    const vista = pintar({ tipo: 'selector', onPulsar });
    expect(vista.querySelector('input[type="file"]')).toBeNull();
    const boton = [...vista.querySelectorAll('button')].find((b) => b.textContent.trim() === texto);
    expect(boton).toBeDefined();
    boton?.click();
    expect(onPulsar).toHaveBeenCalledOnce();
  });
});
