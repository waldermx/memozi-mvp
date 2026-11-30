/**
 * Día local del estudiante (RF-02, Tabla 14). Desfase en minutos respecto de UTC en un instante.
 */
export type UtcOffset = (atMs: number) => number;

export function localDayKey(_atMs: number, _offset: UtcOffset): string {
  throw new Error('sin implementar');
}

export function endOfLocalDayMs(_atMs: number, _offset: UtcOffset): number {
  throw new Error('sin implementar');
}
