import { gradeFromTrace, type Grade, type TraceOutcome } from '../domain/grading';
import type { HelpStage } from '../domain/help-stage';
import { parseLearningStages, serializeLearningStages, withStageReached } from '../domain/learning-progress';
import type { CardState } from '../domain/card';
import { endOfLocalDayMs, localDayKey } from '../domain/calendar';
import { newWordQueue } from '../domain/lessons';
import { buildQueue, newWordsStartedOn, pendingRetries } from '../domain/queue';
import type { Review } from '../domain/review';
import { newWordsPerDay, DEFAULT_SETTINGS } from '../domain/settings';
import { startSession, type StudySession } from '../domain/session';
import type { Clock, ContentCatalog, IdGenerator, ProgressRepository, Scheduler } from './ports';
import { replayCard } from './replay';

export interface StudyDeps {
  readonly progress: ProgressRepository;
  readonly scheduler: Scheduler;
  readonly clock: Clock;
  readonly ids: IdGenerator;
  readonly catalog: ContentCatalog;
  readonly deviceId: string;
  readonly schedulerVersion: string;
}

export interface PreparedSession {
  readonly session: StudySession;
  readonly nextDueMs: number | null;
  /** ADR-0026: lo que falta del cupo diario de palabras nuevas. */
  readonly newLeftToday: number;
  /** Quedan palabras del catálogo sin empezar: Penpot ofrece «Aprender caracteres nuevos». */
  readonly newAvailable: boolean;
  /** Cantidad de palabras que todavía se pueden añadir al aprendizaje extra. */
  readonly newAvailableCount: number;
}

/**
 * Arma la cola de la sesión: repasos vencidos y palabras nuevas según el ritmo (HU-03). El cupo de
 * nuevas es por día local (ADR-0026); con `extraNewWords` el estudiante elige cuántas palabras
 * adicionales quiere aprender aunque el cupo de hoy esté cumplido (Penpot, «Inicio · todo al día»).
 */
export async function prepareSession(
  deps: Pick<StudyDeps, 'progress' | 'clock' | 'catalog'>,
  options: { readonly extraNewWords?: number } = {},
): Promise<PreparedSession> {
  const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
  const cards = await deps.progress.listCards();
  const nowMs = deps.clock.nowMs();
  const offset = (ms: number): number => deps.clock.utcOffsetMinutes(ms);
  const dayKey = (ms: number): string => localDayKey(ms, offset);
  const extraNewWords = options.extraNewWords;
  if (extraNewWords !== undefined && (!Number.isSafeInteger(extraNewWords) || extraNewWords < 1)) {
    throw new RangeError('extraNewWords debe ser un entero positivo');
  }
  const newPerDay = extraNewWords ?? newWordsPerDay(settings.pace);
  const reviews = await deps.progress.listReviews();
  const startedToday = extraNewWords === undefined ? newWordsStartedOn(reviews, dayKey, dayKey(nowMs)) : 0;
  // ADR-0042: las palabras nuevas salen de los niveles en práctica.
  // ADR-0032: las agregadas desde la ficha van primero (Tabla 7), sea cual sea su nivel.
  // Pedido n.º 29 y ADR-0034: antes aún, las que ya pasaron alguna etapa, para terminarlas.
  const known = new Set(cards.map((c) => c.wordId));
  const stages = new Map([...parseLearningStages(await deps.progress.getMeta('etapas'))].filter(([id]) => !known.has(id)));
  const newWordIds = newWordQueue({ words: deps.catalog.words(), levels: settings.practiceLevels, added: await addedWords(deps.progress), inProgress: [...stages.keys()] });
  const newAvailableCount = newWordIds.filter((id) => !known.has(id)).length;
  const queue = buildQueue({
    cards,
    newWordIds,
    nowMs,
    // RF-02 y Tabla 14: el día es el del reloj local del estudiante.
    dayEndMs: endOfLocalDayMs(nowMs, offset),
    utcOffset: offset,
    retryWordIds: pendingRetries(reviews),
    newPerDay,
    newStartedToday: startedToday,
  });
  return {
    session: startSession(queue.items.map((item) => {
      const stage = item.kind === 'new' ? stages.get(item.wordId) : undefined;
      return stage === undefined ? item : { ...item, helpStage: stage };
    })),
    nextDueMs: queue.nextDueMs,
    newLeftToday: Math.max(0, newPerDay - startedToday),
    newAvailable: newAvailableCount > 0,
    newAvailableCount,
  };
}

/**
 * Pedido n.º 29 y ADR-0034: guarda al instante la etapa a la que pasó una palabra nueva (guía o
 * contorno superados), para retomarla aunque la sesión se corte.
 */
export async function recordStageReached(progress: Pick<ProgressRepository, 'getMeta' | 'setMeta'>, wordId: string, stage: HelpStage): Promise<void> {
  const stages = parseLearningStages(await progress.getMeta('etapas'));
  await progress.setMeta('etapas', serializeLearningStages(withStageReached(stages, wordId, stage)));
}

/** ADR-0032: la lista de palabras agregadas a mi estudio; una lista dañada se trata como vacía. */
export async function addedWords(progress: Pick<ProgressRepository, 'getMeta'>): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await progress.getMeta('agregadas')) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Tabla 7 y ADR-0032: «agregar a mi estudio» guarda la palabra al final de la lista. */
export async function addToStudy(progress: Pick<ProgressRepository, 'getMeta' | 'setMeta'>, wordId: string): Promise<void> {
  const current = await addedWords(progress);
  if (!current.includes(wordId)) {
    await progress.setMeta('agregadas', JSON.stringify([...current, wordId]));
  }
}

export interface WordOutcomeInput {
  readonly wordId: string;
  readonly outcome: TraceOutcome;
  readonly errorsByChar: Readonly<Record<string, number>>;
  readonly hints?: number;
  readonly durationMs: number;
}

/** Programa una palabra conocida sin registrar un acierto escrito. */
export async function markKnownWord(deps: StudyDeps, wordId: string): Promise<void> {
  if (await deps.progress.getCard(wordId) !== undefined) { return; }
  const review: Review = {
    id: deps.ids.newId(), wordId, atMs: deps.clock.nowMs(), grade: 'easy',
    errorsByChar: {}, hints: 0, durationMs: 0, deviceId: deps.deviceId,
    schedulerVersion: deps.schedulerVersion, origen: 'omitida',
  };
  const previous = await deps.progress.listReviewsForWord(wordId);
  const card = replayCard(deps.scheduler, wordId, [...previous, review]);
  if (card === null) { throw new Error(`No se pudo recalcular la tarjeta de ${wordId}`); }
  await deps.progress.recordReview(review, card);
}

export interface WordOutcomeResult {
  readonly grade: Grade | null;
  readonly card: CardState | undefined;
}

/**
 * Registra el resultado de una palabra: califica desde los trazos (Tabla 6), agrega
 * un repaso inmutable y recalcula la tarjeta desde todos sus repasos (ADR-0004).
 * Si el estudiante salió antes de terminar, no registra nada.
 */
export async function recordWordOutcome(deps: StudyDeps, input: WordOutcomeInput): Promise<WordOutcomeResult> {
  const grade = gradeFromTrace(input.outcome);
  if (grade === null) {
    return { grade: null, card: await deps.progress.getCard(input.wordId) };
  }
  const review: Review = {
    id: deps.ids.newId(),
    wordId: input.wordId,
    atMs: deps.clock.nowMs(),
    grade,
    errorsByChar: input.errorsByChar,
    hints: input.hints ?? input.outcome.hints,
    durationMs: input.durationMs,
    deviceId: deps.deviceId,
    schedulerVersion: deps.schedulerVersion,
  };
  // Espec. §4.3: la tarjeta se recalcula con sus propios repasos, incluido el nuevo.
  const previous = await deps.progress.listReviewsForWord(input.wordId);
  const card = replayCard(deps.scheduler, input.wordId, [...previous, review]);
  if (card === null) {
    throw new Error(`No se pudo recalcular la tarjeta de ${input.wordId}`);
  }
  // HU-05 y RNF-06: el repaso y la tarjeta se guardan en una sola operación atómica.
  await deps.progress.recordReview(review, card);
  return { grade, card };
}
