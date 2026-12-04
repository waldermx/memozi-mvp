import { describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, BACKUP_VERSION, backupReminderDue, createBackup, parseBackup } from '../../../src/domain/backup';
import type { Review } from '../../../src/domain/review';
import { DEFAULT_SETTINGS } from '../../../src/domain/settings';

// HU-12 y RF-14: el respaldo incluye la versión de su formato; importar fusiona sin
// duplicar; un archivo dañado o de otra versión se rechaza sin tocar los datos.
const review = (id: string, atMs: number): Review => ({
  id,
  wordId: '爱',
  atMs,
  grade: 'good',
  errorsByChar: { 爱: 1 },
  hints: 0,
  durationMs: 2500,
  deviceId: 'dispositivo-1',
  schedulerVersion: 'fsrs-6',
});

describe('respaldo', () => {
  it('crea un archivo con formato, versión, repasos y ajustes', () => {
    const backup = createBackup({ reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 99 });
    expect(backup).toMatchObject({ format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAtMs: 99 });
    expect(backup.reviews).toHaveLength(1);
  });

  it('lo que se exporta se puede leer de nuevo sin pérdida (ida y vuelta)', () => {
    const original = createBackup({ reviews: [review('a', 10), review('b', 20)], settings: DEFAULT_SETTINGS, exportedAtMs: 99 });
    const parsed = parseBackup(JSON.parse(JSON.stringify(original)) as unknown);
    expect(parsed).toEqual({ ok: true, backup: original });
  });

  it('rechaza un archivo que no es de MemoZi', () => {
    expect(parseBackup({ hola: 1 })).toEqual({ ok: false, error: 'formato-invalido' });
    expect(parseBackup('no es json de respaldo')).toEqual({ ok: false, error: 'formato-invalido' });
  });

  it('rechaza una versión de formato que no conoce', () => {
    const backup = createBackup({ reviews: [], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup({ ...backup, version: 99 })).toEqual({ ok: false, error: 'version-no-soportada' });
  });

  it('ADR-0023: el formato 2 admite la calificación «difícil»', () => {
    const backup = createBackup({ reviews: [{ ...review('a', 10), grade: 'hard' }], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup({ ...backup, version: 2 })).toEqual({ ok: true, backup });
  });

  it('el formato 4 admite «excelente», pero el 2 no', () => {
    const backup = createBackup({ reviews: [{ ...review('a', 10), grade: 'easy' }], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(BACKUP_VERSION).toBe(4);
    expect(parseBackup(JSON.parse(JSON.stringify(backup)) as unknown)).toEqual({ ok: true, backup });
    expect(parseBackup({ ...backup, version: 2 })).toEqual({ ok: false, error: 'repaso-invalido' });
  });

  // ADR-0046: el formato 3 se anunció en el ADR-0023 revisado, pero ninguna compilación lo produjo.
  it('el formato 3 quedó reservado sin uso y no se acepta', () => {
    const backup = createBackup({ reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup({ ...backup, version: 3 })).toEqual({ ok: false, error: 'version-no-soportada' });
  });

  it('conserva la marca de palabra conocida y rechaza el marcador en formatos antiguos', () => {
    const backup = createBackup({ reviews: [{ ...review('a', 10), grade: 'easy', origen: 'omitida' }], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup(JSON.parse(JSON.stringify(backup)) as unknown)).toEqual({ ok: true, backup });
    expect(parseBackup({ ...backup, version: 2, reviews: [{ ...review('a', 10), origen: 'omitida' }] })).toEqual({ ok: false, error: 'repaso-invalido' });
    expect(parseBackup({ ...backup, reviews: [{ ...backup.reviews[0], origen: 'desconocido' }] })).toEqual({ ok: false, error: 'repaso-invalido' });
  });

  // H-10 de la revisión del 2026-12-03: al cambiar de teléfono no se pierden las palabras agregadas a
  // mi estudio (ADR-0032) ni las etapas alcanzadas por las palabras nuevas (ADR-0034).
  it('el formato 4 incluye las palabras agregadas y las etapas de aprendizaje (ida y vuelta)', () => {
    const backup = createBackup({
      reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 1,
      addedWords: ['八', '爱'], learningStages: new Map([['八', 'contorno'], ['一', 'lienzo']]),
    });
    expect(backup.addedWords).toEqual(['八', '爱']);
    expect(backup.learningStages).toEqual({ 八: 'contorno', 一: 'lienzo' });
    expect(parseBackup(JSON.parse(JSON.stringify(backup)) as unknown)).toEqual({ ok: true, backup });
  });

  it('un formato 4 sin agregadas ni etapas, o uno anterior, se lee con las dos listas vacías', () => {
    const backup = createBackup({ reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    const sinListas: Record<string, unknown> = { ...backup };
    delete sinListas.addedWords;
    delete sinListas.learningStages;
    expect(parseBackup(sinListas)).toEqual({ ok: true, backup: { ...backup, addedWords: [], learningStages: {} } });
    expect(parseBackup({ ...sinListas, version: 2 })).toEqual({ ok: true, backup: { ...backup, addedWords: [], learningStages: {} } });
  });

  it('rechaza agregadas o etapas mal formadas', () => {
    const backup = createBackup({ reviews: [], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup({ ...backup, addedWords: '八' })).toEqual({ ok: false, error: 'formato-invalido' });
    expect(parseBackup({ ...backup, addedWords: ['八', 3] })).toEqual({ ok: false, error: 'formato-invalido' });
    expect(parseBackup({ ...backup, learningStages: { 八: 'repaso' } })).toEqual({ ok: false, error: 'formato-invalido' });
    expect(parseBackup({ ...backup, learningStages: ['guia'] })).toEqual({ ok: false, error: 'formato-invalido' });
  });

  it('ADR-0023: un respaldo de formato 1 (solo «otra vez» y «bien») se sigue leyendo', () => {
    const backup = createBackup({ reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    const parsed = parseBackup({ ...backup, version: 1 });
    expect(parsed).toEqual({ ok: true, backup });
  });

  it('ADR-0023: un respaldo de formato 1 no puede traer «difícil»', () => {
    const backup = createBackup({ reviews: [{ ...review('a', 10), grade: 'hard' }], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    expect(parseBackup({ ...backup, version: 1 })).toEqual({ ok: false, error: 'repaso-invalido' });
  });

  it('rechaza un repaso mal formado aunque el resto del archivo parezca correcto', () => {
    const backup = createBackup({ reviews: [review('a', 10)], settings: DEFAULT_SETTINGS, exportedAtMs: 1 });
    const roto = { ...backup, reviews: [{ id: 'x', wordId: '爱', atMs: 'ayer', grade: 'good' }] };
    expect(parseBackup(roto)).toEqual({ ok: false, error: 'repaso-invalido' });
  });
});

// Tabla 7: «aviso tras 14 días sin respaldo». Cuenta desde el repaso más antiguo que todavía no
// está en ningún respaldo; si no hay nada sin respaldar, no hay aviso.
describe('aviso de respaldo', () => {
  const DIA = 86_400_000;
  const hoy = 100 * DIA;

  it('sin repasos no avisa', () => {
    expect(backupReminderDue({ reviews: [], lastBackupMs: 0, nowMs: hoy })).toBe(false);
  });

  it('sin respaldo, no avisa si el primer repaso tiene 14 días o menos', () => {
    expect(backupReminderDue({ reviews: [review('a', hoy - 14 * DIA)], lastBackupMs: 0, nowMs: hoy })).toBe(false);
  });

  it('sin respaldo, avisa cuando el primer repaso tiene más de 14 días', () => {
    expect(backupReminderDue({ reviews: [review('a', hoy - 15 * DIA), review('b', hoy - DIA)], lastBackupMs: 0, nowMs: hoy })).toBe(true);
  });

  it('con un respaldo viejo pero sin repasos nuevos desde entonces, no avisa', () => {
    expect(backupReminderDue({ reviews: [review('a', hoy - 40 * DIA)], lastBackupMs: hoy - 30 * DIA, nowMs: hoy })).toBe(false);
  });

  it('avisa cuando el repaso más antiguo sin respaldar tiene más de 14 días', () => {
    const reviews = [review('a', hoy - 40 * DIA), review('b', hoy - 20 * DIA), review('c', hoy - DIA)];
    expect(backupReminderDue({ reviews, lastBackupMs: hoy - 30 * DIA, nowMs: hoy })).toBe(true);
  });

  it('no avisa si lo que falta por respaldar es de los últimos 14 días', () => {
    const reviews = [review('a', hoy - 40 * DIA), review('b', hoy - 10 * DIA)];
    expect(backupReminderDue({ reviews, lastBackupMs: hoy - 30 * DIA, nowMs: hoy })).toBe(false);
  });
});
