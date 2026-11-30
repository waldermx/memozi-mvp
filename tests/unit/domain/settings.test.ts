import { describe, expect, it } from 'vitest';
import { changeSetting, DEFAULT_SETTINGS, mergeSettings, newWordsPerSession, normalizeSettings } from '../../../src/domain/settings';

// RF-13 y HU-11: tres ritmos; el ritmo fija el número de palabras nuevas por sesión.
describe('ajustes', () => {
  it('el ritmo estándar es el predeterminado', () => {
    expect(DEFAULT_SETTINGS.pace).toBe('estandar');
    expect(newWordsPerSession(DEFAULT_SETTINGS.pace)).toBe(10);
  });

  it('el ritmo relajado trae menos palabras nuevas y el intensivo más', () => {
    expect(newWordsPerSession('relajado')).toBeLessThan(newWordsPerSession('estandar'));
    expect(newWordsPerSession('intensivo')).toBeGreaterThan(newWordsPerSession('estandar'));
  });
});

// Tabla 9, Ajustes: «fecha de actualización de cada campo; el cambio más reciente de cada campo
// prevalece». §4.4: los ajustes son la única excepción a la unión de registros.
describe('ajustes con fecha por campo (Tabla 9, §4.4)', () => {
  it('cambiar un campo actualiza solo su fecha', () => {
    const s = changeSetting(DEFAULT_SETTINGS, 'pace', 'intensivo', 500);
    expect(s.pace).toBe('intensivo');
    expect(s.updatedAtMs.pace).toBe(500);
    expect(s.updatedAtMs.theme).toBe(0);
  });

  it('al fusionar, gana el cambio más reciente de cada campo', () => {
    const local = changeSetting(changeSetting(DEFAULT_SETTINGS, 'pace', 'intensivo', 300), 'textSize', 'grande', 100);
    const remoto = changeSetting(changeSetting(DEFAULT_SETTINGS, 'pace', 'relajado', 200), 'textSize', 'muy-grande', 400);
    const fusion = mergeSettings(local, remoto);
    expect(fusion.pace).toBe('intensivo');
    expect(fusion.textSize).toBe('muy-grande');
    expect(fusion.updatedAtMs).toEqual({ ...DEFAULT_SETTINGS.updatedAtMs, pace: 300, textSize: 400 });
  });

  it('la fusión no depende del orden: dos dispositivos llegan al mismo resultado, también en empates', () => {
    const a = changeSetting(DEFAULT_SETTINGS, 'dominantHand', 'izquierda', 100);
    const b = changeSetting(DEFAULT_SETTINGS, 'dominantHand', 'derecha', 100);
    expect(mergeSettings(a, b)).toEqual(mergeSettings(b, a));
  });

  it('normaliza ajustes guardados sin fechas (formato del borrador) con fecha cero', () => {
    const viejos = { pace: 'relajado', theme: 'calma', dominantHand: 'derecha', textSize: 'normal' };
    const s = normalizeSettings(viejos);
    expect(s.pace).toBe('relajado');
    expect(s.updatedAtMs.pace).toBe(0);
  });

  it('descarta valores desconocidos y usa el predeterminado de ese campo', () => {
    const s = normalizeSettings({ pace: 'turbo', theme: 'calma', dominantHand: 'derecha', textSize: 'normal' });
    expect(s.pace).toBe(DEFAULT_SETTINGS.pace);
  });
});
