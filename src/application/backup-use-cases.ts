import { parseBackup, createBackup, type BackupError } from '../domain/backup';
import { DEFAULT_SETTINGS } from '../domain/settings';
import type { ProgressRepository, Scheduler } from './ports';
import { replayCard } from './replay';

/** Exporta el progreso local a un archivo de respaldo (HU-12). */
export async function exportBackup(deps: { progress: ProgressRepository; nowMs: () => number }): Promise<string> {
  const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
  const reviews = await deps.progress.listReviews();
  return JSON.stringify(createBackup({ reviews, settings, exportedAtMs: deps.nowMs() }), null, 2);
}

export type ImportResult = { readonly ok: true; readonly added: number } | { readonly ok: false; readonly error: BackupError };

/**
 * Importa un respaldo: valida primero, después fusiona repasos por identificador y
 * recalcula cada tarjeta afectada (ADR-0004, ADR-0007). Si el archivo no es válido,
 * no se escribe nada.
 */
export async function importBackup(deps: { progress: ProgressRepository; scheduler: Scheduler }, text: string): Promise<ImportResult> {
  const parsed = parseBackup(text);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const { backup } = parsed;
  const added = await deps.progress.appendReviews(backup.reviews);
  const all = await deps.progress.listReviews();
  const wordIds = new Set(all.map((r) => r.wordId));
  for (const wordId of wordIds) {
    const card = replayCard(deps.scheduler, wordId, all);
    if (card !== null) {
      await deps.progress.putCard(card);
    }
  }
  if ((await deps.progress.getSettings()) === undefined) {
    await deps.progress.saveSettings(backup.settings);
  }
  return { ok: true, added };
}
