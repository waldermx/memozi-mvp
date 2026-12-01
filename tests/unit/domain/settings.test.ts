import { describe, expect, it } from 'vitest';
import {
  changeSetting,
  DEFAULT_SETTINGS,
  mergeSettings,
  newWordsPerDay,
  normalizeSettings,
  resetSettings,
  themeAttribute,
} from '../../../src/domain/settings';

// RF-13 y HU-11: tres ritmos; el ritmo fija el número de palabras nuevas por día (ADR-0026).
describe('ajustes', () => {
  it('el ritmo estándar es el predeterminado', () => {
    expect(DEFAULT_SETTINGS.pace).toBe('estandar');
    expect(newWordsPerDay(DEFAULT_SETTINGS.pace)).toBe(10);
  });

  // ADR-0028 y propuesta n.º 9: los ritmos de Penpot (decisión del autor).
  it('los ritmos son 5, 10 y 15 palabras nuevas por día', () => {
    expect(newWordsPerDay('relajado')).toBe(5);
    expect(newWordsPerDay('estandar')).toBe(10);
    expect(newWordsPerDay('intensivo')).toBe(15);
  });

  // ADR-0028, alternativa descartada: 5, 10 y 20 (ADR-0011).
  it('el intensivo ya no trae 20 palabras nuevas', () => {
    expect(newWordsPerDay('intensivo')).not.toBe(20);
  });

  // Revisión del ADR-0028 por el autor (2026-11-30): sin el ajuste «nivel de ayuda»; las palabras
  // nuevas vuelven a la progresión guía → contorno → en blanco (ADR-0018).
  it('no hay ajuste «nivel de ayuda», y uno guardado antes se descarta', () => {
    expect(Object.keys(DEFAULT_SETTINGS)).not.toContain('initialHelp');
    expect(Object.keys(DEFAULT_SETTINGS.updatedAtMs)).not.toContain('initialHelp');
    const viejo = normalizeSettings({ ...DEFAULT_SETTINGS, initialHelp: 'lienzo', updatedAtMs: { ...DEFAULT_SETTINGS.updatedAtMs, initialHelp: 5 } });
    expect(Object.keys(viejo)).not.toContain('initialHelp');
    expect(Object.keys(viejo.updatedAtMs)).not.toContain('initialHelp');
  });

  it('ADR-0028: los predeterminados siguen a Penpot (HSK 1, Calma claro, audio sí)', () => {
    expect(DEFAULT_SETTINGS.newWordsLevel).toBe(1);
    expect(DEFAULT_SETTINGS.theme).toBe('calma');
    expect(DEFAULT_SETTINGS.mode).toBe('claro');
    expect(DEFAULT_SETTINGS.audio).toBe(true);
    expect(DEFAULT_SETTINGS.reduceMotion).toBe(false);
    expect(DEFAULT_SETTINGS.textSize).toBe('normal');
  });

  // HU-11: «cada ajuste ofrece como máximo tres opciones».
  it('ADR-0028: la mano dominante ya no es un ajuste', () => {
    expect('dominantHand' in DEFAULT_SETTINGS).toBe(false);
    expect('dominantHand' in normalizeSettings({ dominantHand: 'izquierda' })).toBe(false);
  });
});

// ADR-0028, regla 4: tema y modo por separado, tres opciones cada uno.
describe('tema y modo (RF-17, ADR-0028)', () => {
  it('el modo claro usa el tema tal cual y el oscuro su variante', () => {
    expect(themeAttribute('pop', 'claro', true)).toBe('pop');
    expect(themeAttribute('te', 'oscuro', false)).toBe('te-oscuro');
    expect(themeAttribute('calma', 'oscuro', false)).toBe('calma-oscuro');
  });

  it('el modo sistema sigue la preferencia del dispositivo', () => {
    expect(themeAttribute('calma', 'sistema', true)).toBe('calma-oscuro');
    expect(themeAttribute('te', 'sistema', false)).toBe('te');
  });

  it('lee «calma-oscuro» guardado antes del ADR-0028 como Calma en modo oscuro, con su fecha', () => {
    const s = normalizeSettings({ theme: 'calma-oscuro', updatedAtMs: { theme: 700 } });
    expect(s.theme).toBe('calma');
    expect(s.mode).toBe('oscuro');
    expect(s.updatedAtMs.mode).toBe(700);
    expect(s.updatedAtMs.theme).toBe(700);
  });

  it('admite Pop y Té (RF-17), que antes se descartaban', () => {
    expect(normalizeSettings({ theme: 'pop' }).theme).toBe('pop');
    expect(normalizeSettings({ theme: 'te', mode: 'sistema' }).mode).toBe('sistema');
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
    const a = changeSetting(DEFAULT_SETTINGS, 'audio', false, 100);
    const b = changeSetting(DEFAULT_SETTINGS, 'audio', true, 100);
    expect(mergeSettings(a, b)).toEqual(mergeSettings(b, a));
    const c = changeSetting(DEFAULT_SETTINGS, 'newWordsLevel', 3, 100);
    const d = changeSetting(DEFAULT_SETTINGS, 'newWordsLevel', 2, 100);
    expect(mergeSettings(c, d)).toEqual(mergeSettings(d, c));
  });

  it('normaliza ajustes guardados sin fechas (formato del borrador) con fecha cero', () => {
    const viejos = { pace: 'relajado', theme: 'calma', dominantHand: 'derecha', textSize: 'normal' };
    const s = normalizeSettings(viejos);
    expect(s.pace).toBe('relajado');
    expect(s.updatedAtMs.pace).toBe(0);
    expect(s.newWordsLevel).toBe(1);
  });

  it('descarta valores desconocidos y usa el predeterminado de ese campo', () => {
    const s = normalizeSettings({ pace: 'turbo', newWordsLevel: 7, initialHelp: 'nada', audio: 'si', mode: 'noche' });
    expect(s.pace).toBe(DEFAULT_SETTINGS.pace);
    expect(s.newWordsLevel).toBe(1);
    expect(s.audio).toBe(true);
    expect(s.mode).toBe('claro');
  });
});

// ADR-0037, regla 7: el nivel de las palabras nuevas admite de HSK 1 a 6.
describe('nivel de las palabras nuevas con HSK 4 a 6 (ADR-0037)', () => {
  it.each([4, 5, 6])('conserva HSK %i al leer los ajustes guardados', (nivel) => {
    expect(normalizeSettings({ newWordsLevel: nivel }).newWordsLevel).toBe(nivel);
  });
});

// Tabla 7, Ajustes: «restablecer valores»; «ninguna opción borra el progreso». ADR-0028, regla 8.
describe('restablecer (Tabla 7, ADR-0028)', () => {
  const cambiados = changeSetting(changeSetting(changeSetting(DEFAULT_SETTINGS, 'pace', 'intensivo', 100), 'theme', 'pop', 100), 'audio', false, 100);

  it('vuelve cada campo a su valor predeterminado con la fecha del restablecimiento', () => {
    const r = resetSettings(cambiados, 900);
    expect(r.pace).toBe('estandar');
    expect(r.theme).toBe('calma');
    expect(r.audio).toBe(true);
    expect(Object.values(r.updatedAtMs).every((t) => t === 900)).toBe(true);
  });

  // ADR-0028, alternativa descartada: restablecer con fecha cero. Un respaldo anterior importado
  // después recuperaría los valores viejos.
  it('un respaldo anterior importado después no deshace el restablecimiento', () => {
    const r = resetSettings(cambiados, 900);
    expect(mergeSettings(r, cambiados)).toEqual(r);
    expect(mergeSettings(cambiados, r)).toEqual(r);
  });
});
