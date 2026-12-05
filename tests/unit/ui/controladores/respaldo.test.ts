// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { createTsFsrsScheduler } from '../../../../src/adapters/scheduling/ts-fsrs-scheduler';
import { es } from '../../../../src/i18n/es';
import { format } from '../../../../src/i18n/format';
import { crearRespaldo, ERRORES_RESPALDO, MENSAJE_MS } from '../../../../src/ui/controladores/respaldo';
import type { AbrirArchivo, GuardarArchivo } from '../../../../src/ui/respaldo';
import { MemoryProgress } from '../../../fakes/memory-progress';
import { esperarPromesas } from './ayudas';

// HU-12, Tabla 7 y ADR-0016 (H-13 y ADR-0052): exportar, importar y el aviso de los 14 días.
const NOW = Date.parse('2026-12-04T18:00:00.000Z');
const DIA = 24 * 3_600_000;

function montar(p: { guardar?: GuardarArchivo; abrir?: AbrirArchivo | null } = {}): { progress: MemoryProgress; mostrar: ReturnType<typeof vi.fn>; respaldo: ReturnType<typeof crearRespaldo> } {
  const progress = new MemoryProgress();
  const mostrar = vi.fn();
  const respaldo = crearRespaldo({
    progress,
    scheduler: createTsFsrsScheduler(),
    clock: { nowMs: () => NOW, utcOffsetMinutes: () => -360 },
    guardarArchivo: p.guardar ?? (() => Promise.resolve('guardado')),
    abrirArchivo: p.abrir ?? null,
    mensajes: { mostrar },
  });
  return { progress, mostrar, respaldo };
}

describe('aviso de respaldo (Tabla 7)', () => {
  it('avisa con repasos y 14 días sin respaldar', async () => {
    const m = montar();
    expect(await m.respaldo.pendiente([{ atMs: NOW - 15 * DIA }])).toBe(true);
    await m.progress.setMeta('lastBackupMs', String(NOW - DIA));
    expect(await m.respaldo.pendiente([{ atMs: NOW - 15 * DIA }])).toBe(false);
  });

  it('sin repasos no hay nada que respaldar', async () => {
    expect(await montar().respaldo.pendiente([])).toBe(false);
  });
});

describe('exportar (HU-12)', () => {
  it('guarda el archivo con el día local en el nombre, anota la fecha, repinta y lo confirma', async () => {
    const guardar = vi.fn<GuardarArchivo>(() => Promise.resolve('guardado'));
    const m = montar({ guardar });
    const volver = vi.fn(() => Promise.resolve());
    await m.respaldo.exportar(volver);
    // 18:00 UTC es mediodía en UTC−6: el día local es el 4.
    expect(guardar.mock.calls[0]?.[0]).toBe('memozi-respaldo-2026-12-04.json');
    expect(JSON.parse(guardar.mock.calls[0]?.[1] ?? '{}')).toHaveProperty('version');
    expect(await m.progress.getMeta('lastBackupMs')).toBe(String(NOW));
    expect(volver).toHaveBeenCalledOnce();
    expect(m.mostrar).toHaveBeenCalledWith(format(es.respaldo.exportado, { archivo: 'memozi-respaldo-2026-12-04.json' }), { duracionMs: MENSAJE_MS });
  });

  it('si se cancela, no anota la fecha ni repinta', async () => {
    const m = montar({ guardar: () => Promise.resolve('cancelado') });
    const volver = vi.fn(() => Promise.resolve());
    await m.respaldo.exportar(volver);
    expect(await m.progress.getMeta('lastBackupMs')).toBeUndefined();
    expect(volver).not.toHaveBeenCalled();
  });

  it('si falla (sin espacio), avisa y la app sigue abierta', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const m = montar({ guardar: () => Promise.reject(new Error('QuotaExceededError')) });
    const volver = vi.fn(() => Promise.resolve());
    await m.respaldo.exportar(volver);
    expect(m.mostrar).toHaveBeenCalledWith(es.respaldo.errorExportar, { aviso: true });
    expect(await m.progress.getMeta('lastBackupMs')).toBeUndefined();
    expect(volver).not.toHaveBeenCalled();
  });
});

describe('importar (ADR-0016 y pedido n.º 34)', () => {
  it('en la PWA es un campo de archivo que entrega el texto', async () => {
    const origen = montar().respaldo.origenImportar(vi.fn(() => Promise.resolve()));
    expect(origen.tipo).toBe('archivo');
    const alTexto = vi.fn(() => Promise.resolve());
    const campo = montar().respaldo.origenImportar(alTexto);
    if (campo.tipo !== 'archivo') throw new Error('Expected a file input');
    campo.onArchivo(new File(['{"a":1}'], 'r.json'));
    await esperarPromesas();
    expect(alTexto).toHaveBeenCalledWith('{"a":1}');
  });

  it('en el APK abre el selector de Android y entrega el texto elegido', async () => {
    const alTexto = vi.fn(() => Promise.resolve());
    const origen = montar({ abrir: () => Promise.resolve({ nombre: 'r.json', texto: 'contenido' }) }).respaldo.origenImportar(alTexto);
    if (origen.tipo !== 'selector') throw new Error('Expected the Android picker');
    origen.onPulsar();
    await esperarPromesas();
    expect(alTexto).toHaveBeenCalledWith('contenido');
  });

  it('si el selector se cierra sin elegir, no hace nada; si falla, avisa', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const alTexto = vi.fn(() => Promise.resolve());
    const cancelado = montar({ abrir: () => Promise.resolve(null) }).respaldo.origenImportar(alTexto);
    if (cancelado.tipo !== 'selector') throw new Error('Expected the Android picker');
    cancelado.onPulsar();
    const m = montar({ abrir: () => Promise.reject(new Error('io')) });
    const fallido = m.respaldo.origenImportar(alTexto);
    if (fallido.tipo !== 'selector') throw new Error('Expected the Android picker');
    fallido.onPulsar();
    await esperarPromesas();
    expect(alTexto).not.toHaveBeenCalled();
    expect(m.mostrar).toHaveBeenCalledWith(es.respaldo.errorLeer, { aviso: true });
  });

  it('un archivo inválido no escribe nada y su error tiene texto', async () => {
    const m = montar();
    const resultado = await m.respaldo.importar('no es json');
    expect(resultado).toEqual({ ok: false, error: 'formato-invalido' });
    expect(ERRORES_RESPALDO['formato-invalido']).toBe(es.respaldo.errorFormato);
    expect(m.progress.writes).toEqual([]);
  });
});
