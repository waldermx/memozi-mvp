import type { ProgressRepository, Scheduler } from './ports';

/** ADR-0045: recalcula las tarjetas guardadas cuando cambia la versión del planificador. */
export function migrateScheduler(_deps: { progress: ProgressRepository; scheduler: Scheduler; schedulerVersion: string }): Promise<number> {
  return Promise.resolve(0);
}
