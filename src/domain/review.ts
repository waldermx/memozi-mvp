import type { Grade } from './grading';

/**
 * Repaso: registro inmutable (ADR-0004). Se agrega y nunca se modifica ni se borra.
 */
export interface Review {
  /** Identificador único universal (UUID v4). Evita duplicados al fusionar. */
  readonly id: string;
  readonly wordId: string;
  readonly atMs: number;
  readonly grade: Grade;
  /** Errores por carácter de la palabra. */
  readonly errorsByChar: Readonly<Record<string, number>>;
  readonly hints: number;
  readonly durationMs: number;
  readonly deviceId: string;
  readonly schedulerVersion: string;
  /** La persona marcó la palabra como conocida sin escribirla. */
  readonly origen?: 'omitida';
}

function compareReviews(a: Review, b: Review): number {
  if (a.atMs !== b.atMs) {
    return a.atMs - b.atMs;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Une dos conjuntos de repasos por identificador (ADR-0007). Es idempotente,
 * no depende del orden de los argumentos y devuelve los repasos ordenados
 * por fecha y, en empate, por identificador.
 */
export function mergeReviews(local: readonly Review[], incoming: readonly Review[]): Review[] {
  const byId = new Map<string, Review>();
  for (const review of [...local, ...incoming]) {
    if (!byId.has(review.id)) {
      byId.set(review.id, review);
    }
  }
  return [...byId.values()].sort(compareReviews);
}
