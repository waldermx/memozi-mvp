import { parseBackup, createBackup, type BackupError } from '../domain/backup';
import type { CardState } from '../domain/card';
import { mergeLearningStages, parseLearningStages, serializeLearningStages } from '../domain/learning-progress';
import { mergeReviews } from '../domain/review';
import { DEFAULT_SETTINGS, mergeSettings } from '../domain/settings';
import type { ProgressRepository, Scheduler } from './ports';
import { replayCard } from './replay';
import { addedWords } from './study';

/**
 * Exporta el progreso local a un archivo de respaldo (HU-12): repasos, ajustes y, desde el formato 4,
 * las palabras agregadas a mi estudio (ADR-0032) y las etapas de las palabras nuevas (ADR-0034).
 */
export async function exportBackup(deps: { progress: ProgressRepository; nowMs: () => number }): Promise<string> {
  const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
  const reviews = await deps.progress.listReviews();
  return JSON.stringify(
    createBackup({
      reviews,
      settings,
      exportedAtMs: deps.nowMs(),
      addedWords: await addedWords(deps.progress),
      learningStages: parseLearningStages(await deps.progress.getMeta('etapas')),
    }),
    null,
    2,
  );
}

export type ImportResult = { readonly ok: true; readonly added: number } | { readonly ok: false; readonly error: BackupError };

/**
 * Importa un respaldo: valida primero, después fusiona repasos por identificador y
 * recalcula cada tarjeta afectada (ADR-0004, ADR-0007). Si el archivo no es válido,
 * no se escribe nada. RNF-06 (H-09 de la revisión del 2026-12-03): todo se calcula antes y se escribe
 * en una sola transacción, así que un corte a la mitad no deja repasos sin su tarjeta.
 */
export async function importBackup(deps: { progress: ProgressRepository; scheduler: Scheduler }, text: string): Promise<ImportResult> {
  const parsed = parseBackup(text);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const { backup } = parsed;
  // Espec. §4.3: solo cambian las tarjetas de las palabras que trae el respaldo, y cada una se
  // recalcula con sus propios repasos (los locales más los importados).
  const cards: CardState[] = [];
  for (const wordId of new Set(backup.reviews.map((r) => r.wordId))) {
    const incoming = backup.reviews.filter((r) => r.wordId === wordId);
    const card = replayCard(deps.scheduler, wordId, mergeReviews(await deps.progress.listReviewsForWord(wordId), incoming));
    if (card !== null) {
      cards.push(card);
    }
  }
  // §4.4: los ajustes se fusionan campo por campo; gana el cambio más reciente de cada uno.
  const local = await deps.progress.getSettings();
  const settings = local === undefined ? backup.settings : mergeSettings(local, backup.settings);
  // ADR-0032 y ADR-0034: las agregadas conservan el orden local y suman las nuevas al final; cada
  // etapa queda en la más avanzada de las dos.
  const localAdded = await addedWords(deps.progress);
  const added = [...localAdded, ...backup.addedWords.filter((id, i, all) => !localAdded.includes(id) && all.indexOf(id) === i)];
  const stages = mergeLearningStages(parseLearningStages(await deps.progress.getMeta('etapas')), new Map(Object.entries(backup.learningStages)));
  const count = await deps.progress.writeAtomically({
    reviews: backup.reviews,
    cards,
    settings,
    meta: [['agregadas', JSON.stringify(added)], ['etapas', serializeLearningStages(stages)]],
  });
  return { ok: true, added: count };
}
