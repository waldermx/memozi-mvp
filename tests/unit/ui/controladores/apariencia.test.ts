// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, themeAttribute } from '../../../../src/domain/settings';
import { aplicarApariencia, crearApariencia } from '../../../../src/ui/controladores/apariencia';

// ADR-0020 y ADR-0028 (H-13 y ADR-0052): la apariencia guardada se aplica como atributos de <html>.
describe('apariencia guardada (ADR-0028)', () => {
  it('pone el tema, el tamaño y el movimiento reducido', () => {
    const raiz = document.createElement('html');
    aplicarApariencia(raiz, { theme: 'te', mode: 'oscuro', textSize: 'grande', reduceMotion: true }, false);
    expect(raiz.dataset['theme']).toBe(themeAttribute('te', 'oscuro', false));
    expect(raiz.dataset['tamano']).toBe('grande');
    expect(raiz.dataset['movimiento']).toBe('reducido');
    aplicarApariencia(raiz, { ...DEFAULT_SETTINGS, reduceMotion: false }, false);
    expect(raiz.dataset['movimiento']).toBeUndefined();
  });

  it('sin ajustes guardados usa los predeterminados', async () => {
    const raiz = document.createElement('html');
    const ajustes = await crearApariencia({ progress: { getSettings: () => Promise.resolve(undefined) }, raiz, oscuro: { matches: false, addEventListener: () => undefined } }).aplicarGuardados();
    expect(ajustes).toBe(DEFAULT_SETTINGS);
    expect(raiz.dataset['theme']).toBe(themeAttribute(DEFAULT_SETTINGS.theme, DEFAULT_SETTINGS.mode, false));
  });

  it('con el modo «Sistema», sigue al dispositivo cuando cambia su preferencia', async () => {
    const raiz = document.createElement('html');
    let oyente: () => void = () => undefined;
    const oscuro = { matches: false, addEventListener: (_t: 'change', f: () => void) => { oyente = f; } };
    const apariencia = crearApariencia({ progress: { getSettings: () => Promise.resolve({ ...DEFAULT_SETTINGS, mode: 'sistema' }) }, raiz, oscuro });
    await apariencia.aplicarGuardados();
    const claro = raiz.dataset['theme'];
    oscuro.matches = true;
    oyente();
    await new Promise((listo) => setTimeout(listo, 0));
    expect(raiz.dataset['theme']).toBe(themeAttribute(DEFAULT_SETTINGS.theme, 'sistema', true));
    expect(raiz.dataset['theme']).not.toBe(claro);
  });

  it('HU-08: previsualiza un tema sin guardarlo', () => {
    const raiz = document.createElement('html');
    crearApariencia({ progress: { getSettings: () => Promise.resolve(undefined) }, raiz, oscuro: { matches: false, addEventListener: () => undefined } }).previsualizar('pop', 'oscuro');
    expect(raiz.dataset['theme']).toBe(themeAttribute('pop', 'oscuro', false));
  });
});
