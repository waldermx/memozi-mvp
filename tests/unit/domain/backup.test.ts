import { describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, BACKUP_VERSION, createBackup, parseBackup } from '../../../src/domain/backup';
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
    expect(BACKUP_VERSION).toBe(2);
    expect(parseBackup(JSON.parse(JSON.stringify(backup)) as unknown)).toEqual({ ok: true, backup });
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
