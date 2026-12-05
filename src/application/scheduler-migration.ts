import type { ProgressRepository, Scheduler } from './ports';
import { replayAll } from './replay';

/**
 * ADR-0045: las tarjetas guardadas son un resultado derivado de los repasos (ADR-0004). Si la versión
 * del planificador cambió (otra retención objetivo u otra escala de notas), se recalculan todas con
 * replayCard y se anota la versión nueva en la misma transacción. Con la versión al día no escribe
 * nada, así que es idempotente; si la escritura falla, el siguiente arranque lo reintenta.
 * Los repasos no cambian: conservan la versión con la que se programaron (Tabla 9, Repaso).
 * Devuelve cuántas tarjetas se recalcularon.
 */
export async function migrateScheduler(deps: { progress: ProgressRepository; scheduler: Scheduler; schedulerVersion: string }): Promise<number> {
  if ((await deps.progress.getMeta('schedulerVersion')) === deps.schedulerVersion) {
    return 0;
  }
  // N-09: los repasos se agrupan por palabra una sola vez (antes, O(palabras × repasos)).
  const cards = replayAll(deps.scheduler, await deps.progress.listReviews());
  await deps.progress.writeAtomically({ cards, meta: [['schedulerVersion', deps.schedulerVersion]] });
  return cards.length;
}
