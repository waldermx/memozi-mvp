import { describe, expect, it } from 'vitest';
import { endOfLocalDayMs, localDayKey, localDaysBetween, type UtcOffset } from '../../../src/domain/calendar';

// Tabla 14: casos de borde de cambio de día y zona horaria. El día del estudiante es el
// de su reloj local; el desfase se inyecta para que el dominio no dependa del sistema.
const MEXICO: UtcOffset = () => -360;
const SHANGHAI: UtcOffset = () => 480;
const UTC: UtcOffset = () => 0;

describe('localDayKey (Tabla 14: zona horaria)', () => {
  it('el mismo instante cae en días distintos según la zona del estudiante', () => {
    const instante = Date.parse('2026-11-28T03:00:00.000Z');
    expect(localDayKey(instante, MEXICO)).toBe('2026-11-27');
    expect(localDayKey(instante, SHANGHAI)).toBe('2026-11-28');
    expect(localDayKey(instante, UTC)).toBe('2026-11-28');
  });

  it('cambia de día justo a la medianoche local', () => {
    const antes = Date.parse('2026-11-28T05:59:59.999Z'); // 23:59:59.999 en México
    const despues = Date.parse('2026-11-28T06:00:00.000Z'); // 00:00 en México
    expect(localDayKey(antes, MEXICO)).toBe('2026-11-27');
    expect(localDayKey(despues, MEXICO)).toBe('2026-11-28');
  });
});

describe('endOfLocalDayMs (Tabla 14: cambio de día)', () => {
  it('devuelve el último milisegundo del día local', () => {
    const mañana = Date.parse('2026-11-27T15:00:00.000Z'); // 09:00 en México
    expect(endOfLocalDayMs(mañana, MEXICO)).toBe(Date.parse('2026-11-28T05:59:59.999Z'));
    expect(endOfLocalDayMs(mañana, SHANGHAI)).toBe(Date.parse('2026-11-27T15:59:59.999Z'));
  });

  it('respeta un cambio de horario a mitad del día', () => {
    // Zona ficticia que pasa de UTC-5 a UTC-6 a las 02:00 locales del 1 de noviembre.
    const cambio = Date.parse('2026-11-01T07:00:00.000Z');
    const conCambio: UtcOffset = (ms) => (ms < cambio ? -300 : -360);
    const mediodia = Date.parse('2026-11-01T18:00:00.000Z'); // 12:00 local (UTC-6)
    expect(endOfLocalDayMs(mediodia, conCambio)).toBe(Date.parse('2026-11-02T05:59:59.999Z'));
    expect(localDayKey(mediodia, conCambio)).toBe('2026-11-01');
  });
});

// HU-03 y Penpot «Inicio · todo al día» («El siguiente es mañana a las 08:30»): días de calendario
// local entre dos instantes, no bloques de 24 horas.
describe('localDaysBetween', () => {
  const MEXICO = (): number => -360;
  it('de las 23:00 a la 01:00 del día siguiente es un día', () => {
    expect(localDaysBetween(Date.parse('2026-11-28T05:00:00.000Z'), Date.parse('2026-11-28T07:00:00.000Z'), MEXICO)).toBe(1);
  });
  it('el mismo día local es cero, y el pasado también', () => {
    expect(localDaysBetween(Date.parse('2026-11-28T07:00:00.000Z'), Date.parse('2026-11-29T05:00:00.000Z'), MEXICO)).toBe(0);
    expect(localDaysBetween(Date.parse('2026-11-28T07:00:00.000Z'), Date.parse('2026-11-20T07:00:00.000Z'), MEXICO)).toBe(0);
  });
});
