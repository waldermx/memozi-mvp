import type { Grade } from './grading';
import type { HelpStage } from './help-stage';
import type { QueueItem } from './queue';

/**
 * Sesión de estudio como máquina de estados pura (Figura 3, Tabla 6).
 * «Otra vez» devuelve la palabra al final de la cola de la sesión; «bien» la quita.
 */

export interface AttemptLogEntry {
  readonly wordId: string;
  readonly kind: QueueItem['kind'];
  readonly grade: Grade;
}

export interface StudySession {
  readonly queue: readonly QueueItem[];
  readonly log: readonly AttemptLogEntry[];
}

export interface SessionSummary {
  /** Palabras distintas trabajadas en la sesión. */
  readonly reviewed: number;
  /** Palabras distintas nuevas trabajadas en la sesión. */
  readonly newWords: number;
  /** Palabras cuyo primer intento fue «bien». */
  readonly firstTryCorrect: number;
  readonly done: boolean;
  readonly nextDueMs: number | null;
}

export function startSession(items: readonly QueueItem[]): StudySession {
  return { queue: [...items], log: [] };
}

export function currentItem(session: StudySession): QueueItem | undefined {
  return session.queue[0];
}

export function completeItem(session: StudySession, grade: Grade, _retryStage?: HelpStage): StudySession {
  const [head, ...rest] = session.queue;
  if (head === undefined) {
    return session;
  }
  const log = [...session.log, { wordId: head.wordId, kind: head.kind, grade }];
  const queue = grade === 'again' ? [...rest, head] : rest;
  return { queue, log };
}

export const INTERLEAVE_GAP = 3;

export function advanceStage(session: StudySession): StudySession {
  return session;
}

export function sessionProgress(_session: StudySession): { actual: number; total: number } {
  return { actual: 0, total: 0 };
}

export function summarizeSession(session: StudySession, nextDueMs: number | null): SessionSummary {
  const firstAttempt = new Map<string, AttemptLogEntry>();
  const kinds = new Map<string, QueueItem['kind']>();
  for (const entry of session.log) {
    if (!firstAttempt.has(entry.wordId)) {
      firstAttempt.set(entry.wordId, entry);
    }
    kinds.set(entry.wordId, entry.kind);
  }
  const newWords = [...kinds.values()].filter((kind) => kind === 'new').length;
  const firstTryCorrect = [...firstAttempt.values()].filter((e) => e.grade === 'good').length;
  return {
    reviewed: firstAttempt.size,
    newWords,
    firstTryCorrect,
    done: session.queue.length === 0,
    nextDueMs,
  };
}
