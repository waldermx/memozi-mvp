import type { StudySession } from '../domain/session';
import { sessionRecordOf, type SessionRecord } from '../domain/session-record';
import type { Clock, IdGenerator, ProgressRepository } from './ports';

export interface SessionDeps {
  readonly progress: ProgressRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

/**
 * Guarda el registro de la sesión (Tabla 9). Se llama al terminar, al salir a media sesión y al pasar
 * a segundo plano, porque la sesión se interrumpe en cualquier momento sin perder lo hecho (§3.4).
 */
export async function closeSession(deps: SessionDeps, session: StudySession, startedAtMs: number, id?: string): Promise<SessionRecord | null> {
  // Pedido n.º 29 y ADR-0034: con el mismo identificador, guardar otra vez actualiza el registro.
  const record = sessionRecordOf(session, { id: id ?? deps.ids.newId(), startedAtMs, endedAtMs: deps.clock.nowMs() });
  if (record !== null) {
    await deps.progress.saveSession(record);
  }
  return record;
}

/**
 * Identificador del dispositivo (Tabla 9, Repaso; §4.4). Se crea la primera vez y vive en
 * IndexedDB con el progreso, de modo que borrar los datos del sitio los borra juntos.
 */
export async function ensureDeviceId(deps: Pick<SessionDeps, 'progress' | 'ids'>): Promise<string> {
  const existing = await deps.progress.getMeta('deviceId');
  if (existing !== undefined) {
    return existing;
  }
  const created = deps.ids.newId();
  await deps.progress.setMeta('deviceId', created);
  return created;
}
