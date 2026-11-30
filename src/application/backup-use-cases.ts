import { parseBackup, createBackup, type BackupError } from '../domain/backup';
import { DEFAULT_SETTINGS, mergeSettings } from '../domain/settings';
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
  // Espec. §4.3: solo cambian las tarjetas de las palabras que trae el respaldo, y cada una se
  // recalcula con sus propios repasos (los locales más los importados).
  for (const wordId of new Set(backup.reviews.map((r) => r.wordId))) {
    const card = replayCard(deps.scheduler, wordId, await deps.progress.listReviewsForWord(wordId));
    if (card !== null) {
      await deps.progress.putCard(card);
    }
  }
  // §4.4: los ajustes se fusionan campo por campo; gana el cambio más reciente de cada uno.
  const local = await deps.progress.getSettings();
  await deps.progress.saveSettings(local === undefined ? backup.settings : mergeSettings(local, backup.settings));
  return { ok: true, added };
}
