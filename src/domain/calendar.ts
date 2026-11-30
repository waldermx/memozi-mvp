/**
 * Día local del estudiante. Espec. RF-02: los repasos se presentan «cada día», y el día es el
 * del reloj del estudiante, no el de UTC. Tabla 14: casos de borde de cambio de día y zona
 * horaria. El desfase se recibe como función para que el dominio no dependa de la zona del
 * sistema y las pruebas puedan fijarla.
 */

/** Desfase local respecto de UTC, en minutos, en el instante dado (México: -360). */
export type UtcOffset = (atMs: number) => number;

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;

/** Fecha local «AAAA-MM-DD» del instante. */
export function localDayKey(atMs: number, offset: UtcOffset): string {
  return new Date(atMs + offset(atMs) * MINUTE_MS).toISOString().slice(0, 10);
}

/**
 * Último milisegundo del día local que contiene el instante. Si el horario cambia durante
 * ese día, se usa el desfase vigente al terminar el día.
 */
export function endOfLocalDayMs(atMs: number, offset: UtcOffset): number {
  const localMs = atMs + offset(atMs) * MINUTE_MS;
  const nextLocalMidnight = Math.floor(localMs / DAY_MS) * DAY_MS + DAY_MS;
  const guess = nextLocalMidnight - offset(atMs) * MINUTE_MS;
  return nextLocalMidnight - offset(guess) * MINUTE_MS - 1;
}

/** Suma días de calendario a una fecha «AAAA-MM-DD», sin depender de la hora ni del horario. */
export function addDaysToKey(dayKey: string, days: number): string {
  return new Date(Date.parse(`${dayKey}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Días de calendario local de `fromMs` a `toMs` (0 si es el mismo día o ya pasó). ADR-0017. */
export function localDaysBetween(fromMs: number, toMs: number, offset: UtcOffset): number {
  const days = (Date.parse(localDayKey(toMs, offset)) - Date.parse(localDayKey(fromMs, offset))) / DAY_MS;
  return Math.max(0, Math.round(days));
}
