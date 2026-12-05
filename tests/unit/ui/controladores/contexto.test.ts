// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ContentWord } from '../../../../src/application/ports';
import { DEFAULT_SETTINGS } from '../../../../src/domain/settings';
import type { Pronunciacion } from '../../../../src/ui/audio';
import { crearAudioDePalabra, crearIndicePalabras, piezasDe, textoCuando } from '../../../../src/ui/controladores/contexto';
import { palabra, TRAZOS } from './ayudas';

// H-13 y ADR-0052: piezas que comparten los controladores, con sus dependencias explícitas.
describe('índice de palabras (RF-15)', () => {
  it('indexa por id y reutiliza el índice mientras el catálogo devuelva la misma lista', () => {
    const lista: ContentWord[] = [palabra('爱'), palabra('八', { level: 2 })];
    const catalogo = { words: vi.fn(() => lista) };
    const indice = crearIndicePalabras(catalogo);
    const primero = indice.porId();
    expect(primero.get('八')?.level).toBe(2);
    expect(indice.porId()).toBe(primero);
  });

  it('rehace el índice si el catálogo devuelve una lista nueva (ADR-0041: HSK 4 a 6 llegan después)', () => {
    let lista: ContentWord[] = [palabra('爱')];
    const indice = crearIndicePalabras({ words: () => lista });
    const antes = indice.porId();
    lista = [...lista, palabra('八', { level: 4 })];
    expect(indice.porId()).not.toBe(antes);
    expect(indice.porId().has('八')).toBe(true);
  });

  it('da los niveles con palabras, sin repetir y de menor a mayor', () => {
    const indice = crearIndicePalabras({ words: () => [palabra('a', { level: 3 }), palabra('b', { level: 1 }), palabra('c', { level: 3 })] });
    expect(indice.niveles()).toEqual([1, 3]);
  });
});

describe('trazos de una palabra (Tabla 9, Carácter)', () => {
  it('devuelve un trazo por carácter, en orden', () => {
    expect(piezasDe(() => TRAZOS, palabra('爸爸')).map((p) => p.character)).toEqual(['爸', '爸']);
  });

  it('falla con el carácter que falta si el paquete no lo trae', () => {
    expect(() => piezasDe((c) => (c === '爱' ? TRAZOS : undefined), palabra('爱情'))).toThrow('情');
  });
});

describe('pronunciación de una palabra (ADR-0036, ADR-0029 y ADR-0028)', () => {
  const pronunciacion = (fuente: 'grabacion' | null): Pronunciacion => ({
    fuente: () => fuente,
    decir: vi.fn(() => Promise.resolve()),
    hayVoz: () => false,
  });

  it('está activa con grabación y el audio en sus valores predeterminados', async () => {
    const audio = crearAudioDePalabra({ pronunciacion: pronunciacion('grabacion'), progress: { getSettings: () => Promise.resolve(undefined) } });
    expect(await audio.activo(palabra('爱'))).toBe(DEFAULT_SETTINGS.audio);
  });

  it('no está activa sin grabación ni voz, aunque el ajuste lo permita', async () => {
    const audio = crearAudioDePalabra({ pronunciacion: pronunciacion(null), progress: { getSettings: () => Promise.resolve(DEFAULT_SETTINGS) } });
    expect(await audio.activo(palabra('爱'))).toBe(false);
  });

  it('no está activa si el estudiante apagó el audio', async () => {
    const audio = crearAudioDePalabra({ pronunciacion: pronunciacion('grabacion'), progress: { getSettings: () => Promise.resolve({ ...DEFAULT_SETTINGS, audio: false }) } });
    expect(await audio.activo(palabra('爱'))).toBe(false);
  });

  it('«decir» delega en la pronunciación', () => {
    const decir = vi.fn(() => Promise.resolve());
    crearAudioDePalabra({ pronunciacion: { ...pronunciacion('grabacion'), decir }, progress: { getSettings: () => Promise.resolve(undefined) } }).decir(palabra('爱'));
    expect(decir).toHaveBeenCalledOnce();
  });
});

describe('texto del próximo repaso (ADR-0047)', () => {
  const NOW = Date.parse('2026-12-04T12:00:00.000Z');
  const reloj = { nowMs: () => NOW, utcOffsetMinutes: () => -360 };

  it('sin próximo repaso no hay texto', () => {
    expect(textoCuando(reloj, null)).toBeNull();
  });

  it('cuenta días locales: hoy, mañana y en n días', () => {
    expect(textoCuando(reloj, NOW + 3_600_000)).toBe('hoy');
    expect(textoCuando(reloj, NOW + 24 * 3_600_000)).toBe('mañana');
    expect(textoCuando(reloj, NOW + 3 * 24 * 3_600_000)).toBe('en 3 días');
  });
});
