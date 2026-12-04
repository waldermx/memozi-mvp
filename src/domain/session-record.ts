import { isCleanAttempt, type AttemptLogEntry, type StudySession } from './session';

/**
 * Registro de una sesión (Tabla 9, Sesión: «Inicio, fin, palabras nuevas y repasos»). Se guarda
 * al terminar o al salir, y alimenta el resumen y los avances. Las palabras nuevas y las
 * repasadas van por separado, como pide HU-07.
 */
export interface SessionRecord {
  readonly id: string;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly newWordIds: readonly string[];
  readonly reviewedWordIds: readonly string[];
  /** Palabras terminadas, contando las repeticiones por «otra vez». */
  readonly attempts: number;
  /** Palabras cuyo primer intento fue sin errores ni pistas. */
  readonly firstTryCorrect: number;
}

/** Devuelve null si no se terminó ninguna palabra: una sesión vacía no deja rastro. */
export function sessionRecordOf(session: StudySession, when: { id: string; startedAtMs: number; endedAtMs: number }): SessionRecord | null {
  if (session.log.length === 0) {
    return null;
  }
  const firstGrade = new Map<string, AttemptLogEntry>();
  const newWordIds: string[] = [];
  const reviewedWordIds: string[] = [];
  for (const entry of session.log) {
    if (firstGrade.has(entry.wordId)) {
      continue;
    }
    firstGrade.set(entry.wordId, entry);
    (entry.kind === 'new' ? newWordIds : reviewedWordIds).push(entry.wordId);
  }
  return {
    ...when,
    newWordIds,
    reviewedWordIds,
    attempts: session.log.length,
    firstTryCorrect: [...firstGrade.values()].filter(isCleanAttempt).length,
  };
}
