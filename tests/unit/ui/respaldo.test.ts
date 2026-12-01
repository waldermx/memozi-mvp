import { describe, expect, it, vi } from 'vitest';
import { abrirConSelector, guardarConSelector, guardarEnNavegador } from '../../../src/ui/respaldo';

// HU-12 y Tabla 7: exportar deja un archivo que el usuario guarda.
describe('guardar el respaldo en la PWA', () => {
  it('descarga el archivo con su nombre y libera la URL', async () => {
    const clic = vi.fn();
    const creado = { href: '', download: '', click: clic };
    const doc = { createElement: vi.fn(() => creado) };
    const url = { createObjectURL: vi.fn(() => 'blob:1'), revokeObjectURL: vi.fn() };
    const guardar = guardarEnNavegador(doc as unknown as Document, url);

    await expect(guardar('memozi-respaldo-2026-12-01.json', '{}')).resolves.toBe('guardado');
    expect(doc.createElement).toHaveBeenCalledWith('a');
    expect(creado.download).toBe('memozi-respaldo-2026-12-01.json');
    expect(creado.href).toBe('blob:1');
    expect(clic).toHaveBeenCalledOnce();
    expect(url.revokeObjectURL).toHaveBeenCalledWith('blob:1');
  });
});

// Pedido n.º 34 (decisión del autor, 2026-12-01): en el APK, el archivo se guarda con el selector
// «Guardar como» de Android (SAF), en la carpeta que elija el usuario, para que «Importar» lo encuentre.
describe('guardar el respaldo en el APK con el selector de Android', () => {
  it('abre «Guardar como» con el nombre y el tipo, y escribe el contenido', async () => {
    const guardarComo = vi.fn(() => Promise.resolve({ guardado: true }));
    await expect(guardarConSelector({ guardarComo })('memozi-respaldo-2026-12-01.json', '{"a":1}')).resolves.toBe('guardado');
    expect(guardarComo).toHaveBeenCalledWith({ nombre: 'memozi-respaldo-2026-12-01.json', contenido: '{"a":1}', tipo: 'application/json' });
  });

  it('si el usuario cierra el selector sin guardar, no cuenta como respaldo', async () => {
    const guardarComo = vi.fn(() => Promise.resolve({ guardado: false }));
    await expect(guardarConSelector({ guardarComo })('r.json', '{}')).resolves.toBe('cancelado');
  });

  it('si no se puede escribir (por ejemplo, sin espacio), falla', async () => {
    const guardarComo = vi.fn(() => Promise.reject(new Error('No space left on device')));
    await expect(guardarConSelector({ guardarComo })('r.json', '{}')).rejects.toThrow('No space left');
  });
});

// Pedido n.º 34: importar en el APK lee el archivo en Android (el WebView lo entregaba vacío).
describe('abrir el respaldo en el APK con el selector de Android', () => {
  const selector = (abrir: () => Promise<{ abierto: boolean; nombre?: string; contenido?: string }>) => ({ guardarComo: vi.fn(), abrir });

  it('devuelve el nombre y el texto del archivo elegido', async () => {
    const abrir = vi.fn(() => Promise.resolve({ abierto: true, nombre: 'r.json', contenido: '{"a":1}' }));
    await expect(abrirConSelector(selector(abrir))()).resolves.toEqual({ nombre: 'r.json', texto: '{"a":1}' });
  });

  it('si el usuario cierra el selector, no hay archivo', async () => {
    await expect(abrirConSelector(selector(() => Promise.resolve({ abierto: false })))()).resolves.toBeNull();
  });

  it('si no se puede leer, falla', async () => {
    await expect(abrirConSelector(selector(() => Promise.reject(new Error('sin permiso'))))()).rejects.toThrow('sin permiso');
  });
});
