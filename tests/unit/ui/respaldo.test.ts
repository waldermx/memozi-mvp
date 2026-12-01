import { describe, expect, it, vi } from 'vitest';
import { guardarEnApk, guardarEnNavegador } from '../../../src/ui/respaldo';

// HU-12 y Tabla 7: exportar deja un archivo que el usuario guarda. En el APK no hay descargas
// (ADR-0033): se escribe en la caché de la app y se abre el menú de compartir de Android.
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

describe('guardar el respaldo en el APK', () => {
  it('escribe el archivo en la caché y lo comparte', async () => {
    const writeFile = vi.fn(() => Promise.resolve({ uri: 'file:///cache/memozi-respaldo.json' }));
    const share = vi.fn(() => Promise.resolve({ activityType: 'com.google.android.apps.docs' }));
    const guardar = guardarEnApk({ writeFile }, { share }, 'Guardar el respaldo');

    await expect(guardar('memozi-respaldo.json', '{"a":1}')).resolves.toBe('guardado');
    expect(writeFile).toHaveBeenCalledWith({ path: 'memozi-respaldo.json', data: '{"a":1}', directory: 'CACHE', encoding: 'utf8' });
    expect(share).toHaveBeenCalledWith({ title: 'memozi-respaldo.json', files: ['file:///cache/memozi-respaldo.json'], dialogTitle: 'Guardar el respaldo' });
  });

  it('si el usuario cierra el menú de compartir, no cuenta como respaldo', async () => {
    const writeFile = vi.fn(() => Promise.resolve({ uri: 'file:///cache/r.json' }));
    const share = vi.fn(() => Promise.reject(new Error('Share canceled')));
    await expect(guardarEnApk({ writeFile }, { share }, 'x')('r.json', '{}')).resolves.toBe('cancelado');
  });

  it('si no se puede escribir el archivo, falla y no abre el menú', async () => {
    const writeFile = vi.fn(() => Promise.reject(new Error('No space left on device')));
    const share = vi.fn();
    await expect(guardarEnApk({ writeFile }, { share }, 'x')('r.json', '{}')).rejects.toThrow('No space left');
    expect(share).not.toHaveBeenCalled();
  });

  it('si compartir falla por otra razón, falla', async () => {
    const writeFile = vi.fn(() => Promise.resolve({ uri: 'file:///cache/r.json' }));
    const share = vi.fn(() => Promise.reject(new Error('No Activity found')));
    await expect(guardarEnApk({ writeFile }, { share }, 'x')('r.json', '{}')).rejects.toThrow('No Activity found');
  });
});
