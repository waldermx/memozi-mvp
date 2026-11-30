import type { StudySession } from './session';

/** Tabla 9, Sesión. */
export interface SessionRecord {
  readonly id: string;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly newWordIds: readonly string[];
  readonly reviewedWordIds: readonly string[];
  readonly attempts: number;
  readonly firstTryCorrect: number;
}

export function sessionRecordOf(_session: StudySession, _when: { id: string; startedAtMs: number; endedAtMs: number }): SessionRecord | null {
  return null;
}
