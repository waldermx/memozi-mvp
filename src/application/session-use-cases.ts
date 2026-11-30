import type { StudySession } from '../domain/session';
import type { SessionRecord } from '../domain/session-record';
import type { Clock, IdGenerator, ProgressRepository } from './ports';

export interface SessionDeps {
  readonly progress: ProgressRepository;
  readonly clock: Clock;
  readonly ids: IdGenerator;
}

export function closeSession(_deps: SessionDeps, _session: StudySession, _startedAtMs: number): Promise<SessionRecord | null> {
  return Promise.resolve(null);
}

export function ensureDeviceId(_deps: Pick<SessionDeps, 'progress' | 'ids'>): Promise<string> {
  return Promise.resolve('');
}
