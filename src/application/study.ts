import { gradeFromTrace, type Grade, type TraceOutcome } from '../domain/grading';
import type { CardState } from '../domain/card';
import { endOfLocalDayMs } from '../domain/calendar';
import { buildQueue } from '../domain/queue';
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
  readonly newLeftToday: number;
  readonly newAvailable: boolean;
}

/** Arma la cola de la sesión: repasos vencidos y palabras nuevas según el ritmo (HU-03). */
export async function prepareSession(deps: Pick<StudyDeps, 'progress' | 'clock' | 'catalog'>, _options: { readonly extraNew?: boolean } = {}): Promise<PreparedSession> {
  const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
  const cards = await deps.progress.listCards();
  const nowMs = deps.clock.nowMs();
  const queue = buildQueue({
    cards,
    newWordIds: deps.catalog.words().map((w) => w.id),
    nowMs,
    // RF-02 y Tabla 14: el día es el del reloj local del estudiante.
    dayEndMs: endOfLocalDayMs(nowMs, (ms) => deps.clock.utcOffsetMinutes(ms)),
    newPerDay: newWordsPerDay(settings.pace),
  });
  return { session: startSession(queue.items), nextDueMs: queue.nextDueMs, newLeftToday: 0, newAvailable: false };
}

export interface WordOutcomeInput {
  readonly wordId: string;
  readonly outcome: TraceOutcome;
  readonly errorsByChar: Readonly<Record<string, number>>;
  readonly hints?: number;
  readonly durationMs: number;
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
