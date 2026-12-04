import type { Grade } from './grading';
import { nextStage, stagesFrom, startingStage, type HelpStage } from './help-stage';
import type { QueueItem } from './queue';

/**
 * Sesión de estudio como máquina de estados pura (Figura 3, Tabla 6, ADR-0024).
 * Cada elemento de la cola es un turno: una palabra en una etapa de ayuda. Las etapas sin calificar
 * (guía y contorno) devuelven la palabra unos turnos más atrás con la etapa siguiente; el lienzo en
 * blanco se califica: «excelente», «bien» y «difícil» la quitan; «otra vez» la devuelve a la cola.
 */

export interface AttemptLogEntry {
  readonly wordId: string;
  readonly kind: QueueItem['kind'];
  readonly grade: Grade;
  /** Si se especifica, indica que el intento fue sin errores ni pistas. */
  readonly clean?: boolean;
}

/** Un turno: la palabra y la etapa en que se practica ahora. */
export type SessionItem = QueueItem & { readonly helpStage: HelpStage };

export interface StudySession {
  readonly queue: readonly SessionItem[];
  readonly log: readonly AttemptLogEntry[];
  /** Turnos terminados, calificados o no (ADR-0024). */
  readonly turnsDone: number;
}

export interface SessionSummary {
  /** HU-07: palabras distintas repasadas (las que ya se estudiaban). */
  readonly reviewed: number;
  /** HU-07: palabras distintas nuevas trabajadas en la sesión. */
  readonly newWords: number;
  /** Penpot «Resumen de sesión»: las palabras nuevas de hoy, en el orden en que se terminaron. */
  readonly newWordIds: readonly string[];
  /** Palabras cuyo primer intento fue sin errores ni pistas. */
  readonly firstTryCorrect: number;
  readonly done: boolean;
  readonly nextDueMs: number | null;
}

/**
 * ADR-0024 y propuesta n.º 14: tras una etapa sin calificar, la palabra vuelve después de tres turnos
 * de otras palabras, para no escribir el mismo carácter varias veces seguidas. Decisión del autor;
 * es una constante del dominio que se revisará con datos de uso.
 */
export const INTERLEAVE_GAP = 3;

export function startSession(items: readonly QueueItem[]): StudySession {
  return { queue: items.map((item) => ({ ...item, helpStage: startingStage(item) })), log: [], turnsDone: 0 };
}

export function currentItem(session: StudySession): SessionItem | undefined {
  return session.queue[0];
}

/** Una palabra declarada conocida no es un intento escrito. */
export function skipItem(session: StudySession): StudySession {
  return { ...session, queue: session.queue.slice(1) };
}

/** ADR-0024: termina un turno de guía o contorno; la palabra vuelve con la etapa siguiente. */
export function advanceStage(session: StudySession): StudySession {
  const [head, ...rest] = session.queue;
  const next = head === undefined ? null : nextStage(head.helpStage);
  if (head === undefined || next === null) {
    return session;
  }
  return { ...session, queue: reinsert({ ...head, helpStage: next }, rest), turnsDone: session.turnsDone + 1 };
}

/**
 * Revisión del ADR-0025 por el autor: ver la animación en la guía o el contorno no pasa la etapa.
 * La palabra vuelve después de INTERLEAVE_GAP turnos en la misma etapa.
 */
export function repeatStage(session: StudySession): StudySession {
  const [head, ...rest] = session.queue;
  if (head === undefined || head.helpStage === 'lienzo') {
    return session;
  }
  return { ...session, queue: reinsert(head, rest), turnsDone: session.turnsDone + 1 };
}

/** ADR-0024: la palabra vuelve después de INTERLEAVE_GAP turnos de otras palabras, o al final. */
function reinsert(item: SessionItem, rest: readonly SessionItem[]): SessionItem[] {
  const at = Math.min(INTERLEAVE_GAP, rest.length);
  return [...rest.slice(0, at), item, ...rest.slice(at)];
}

/**
 * Termina el turno calificado. Tabla 6: «otra vez» devuelve la palabra al final de la cola de la
 * sesión; una nueva, con la etapa de su tarjeta recalculada (ADR-0018), y un repaso, en blanco
 * (§3.4). Las demás notas la quitan (ADR-0023).
 */
export function completeItem(session: StudySession, grade: Grade, retryStage?: HelpStage, clean?: boolean): StudySession {
  const [head, ...rest] = session.queue;
  if (head === undefined) {
    return session;
  }
  const log = [...session.log, { wordId: head.wordId, kind: head.kind, grade, ...(clean === undefined ? {} : { clean }) }];
  // §3.4: un repaso vuelve en blanco; una palabra nueva, con la etapa de su tarjeta (ADR-0018).
  const retry: SessionItem = { ...head, helpStage: head.kind === 'review' ? 'lienzo' : (retryStage ?? 'contorno') };
  const queue = grade === 'again' ? [...rest, retry] : rest;
  return { queue, log, turnsDone: session.turnsDone + 1 };
}

/** Barra superior de la sesión: el turno actual y los que faltan según la etapa de cada palabra. */
export function sessionProgress(session: StudySession): { actual: number; total: number } {
  const pending = session.queue.reduce((sum, item) => sum + stagesFrom(item.helpStage).length, 0);
  return { actual: session.turnsDone + 1, total: session.turnsDone + pending };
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
  const newWordIds = [...kinds].filter(([, kind]) => kind === 'new').map(([id]) => id);
  const firstTryCorrect = [...firstAttempt.values()].filter(isCleanAttempt).length;
  return {
    // HU-07: repasadas y nuevas por separado; antes las repasadas incluían las nuevas.
    reviewed: kinds.size - newWordIds.length,
    newWords: newWordIds.length,
    newWordIds,
    firstTryCorrect,
    done: session.queue.length === 0,
    nextDueMs,
  };
}

/** Los registros antiguos de sesión identificaban un intento limpio mediante «bien». */
export function isCleanAttempt(entry: AttemptLogEntry): boolean {
  return entry.clean ?? (entry.grade === 'good' || entry.grade === 'easy');
}

/**
 * Pedido n.º 12 del autor: palabras distintas que faltan para terminar la sesión, incluida la que está en
 * curso. Una palabra nueva ocupa varios turnos (ADR-0024), pero cuenta una vez.
 */
export function remainingWords(session: StudySession): number {
  return new Set(session.queue.map((i) => i.wordId)).size;
}
