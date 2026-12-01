import { describe, expect, it } from 'vitest';
import { closeSession, ensureDeviceId } from '../../../src/application/session-use-cases';
import { completeItem, startSession } from '../../../src/domain/session';
import { MemoryProgress } from '../../fakes/memory-progress';

const NOW = Date.parse('2026-11-30T15:00:00.000Z');

function deps(progress = new MemoryProgress()) {
  let n = 0;
  return { progress, clock: { nowMs: () => NOW, utcOffsetMinutes: () => 0 }, ids: { newId: () => `id-${String(++n)}` } };
}

// Tabla 9, Sesión; Espec. §3.4: la sesión se interrumpe en cualquier momento sin perder lo hecho.
describe('cerrar la sesión', () => {
  it('guarda el registro de la sesión al terminar', async () => {
    const d = deps();
    const s = completeItem(startSession([{ wordId: 'a', kind: 'new' }]), 'good');
    const record = await closeSession(d, s, NOW - 60_000);
    expect(record?.endedAtMs).toBe(NOW);
    expect(await d.progress.listSessions()).toEqual([record]);
  });

  it('también la guarda si el estudiante sale a media sesión', async () => {
    const d = deps();
    const s = completeItem(startSession([{ wordId: 'a', kind: 'review' }, { wordId: 'b', kind: 'review' }]), 'good');
    await closeSession(d, s, NOW - 1000);
    expect((await d.progress.listSessions())[0]?.reviewedWordIds).toEqual(['a']);
  });

  // Pedido n.º 29 y ADR-0034: al pasar a segundo plano se guarda, y al seguir se actualiza el mismo registro.
  it('con el mismo identificador, guardar otra vez actualiza el registro en lugar de duplicarlo', async () => {
    const d = deps();
    let s = completeItem(startSession([{ wordId: 'a', kind: 'review' }, { wordId: 'b', kind: 'review' }]), 'good');
    await closeSession(d, s, NOW - 1000, 'sesion-1');
    s = completeItem(s, 'good');
    await closeSession(d, s, NOW - 1000, 'sesion-1');
    const guardadas = await d.progress.listSessions();
    expect(guardadas).toHaveLength(1);
    expect(guardadas[0]?.id).toBe('sesion-1');
    expect(guardadas[0]?.reviewedWordIds).toEqual(['a', 'b']);
  });

  it('no guarda nada si no se terminó ninguna palabra', async () => {
    const d = deps();
    await closeSession(d, startSession([{ wordId: 'a', kind: 'review' }]), NOW - 1000);
    expect(await d.progress.listSessions()).toEqual([]);
  });
});

// Tabla 9, Repaso: cada repaso lleva el dispositivo que lo hizo, para la sincronización (§4.4).
describe('identificador del dispositivo', () => {
  it('se crea una vez y se reutiliza', async () => {
    const d = deps();
    const first = await ensureDeviceId(d);
    expect(first).toBe('id-1');
    expect(await ensureDeviceId(d)).toBe('id-1');
    expect(d.progress.meta.get('deviceId')).toBe('id-1');
  });
});
