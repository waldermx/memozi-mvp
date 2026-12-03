// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { etiquetaEtapa, presentacionView, trazoView } from '../../../src/ui/sesion';

// ADR-0018 y ADR-0021: el repaso solo se escribe «de memoria» en el lienzo en blanco.
describe('rótulo de la etapa (ADR-0018)', () => {
  it('una palabra nueva usa el nombre de cada etapa', () => {
    expect(etiquetaEtapa('guia', 'new')).toBe('Trazos guía');
    expect(etiquetaEtapa('contorno', 'new')).toBe('Contorno');
    expect(etiquetaEtapa('lienzo', 'new')).toBe('En blanco');
  });

  it('el repaso llama «De memoria» solo al lienzo en blanco', () => {
    expect(etiquetaEtapa('lienzo', 'review')).toBe('De memoria');
    // Reaprendizaje tras un fallo: la etapa conserva su nombre para no confundirse con la evaluada.
    expect(etiquetaEtapa('contorno', 'review')).toBe('Contorno');
  });
});

// Pedido n.º 10: la barra superior dice con texto si la palabra está en aprendizaje o en repaso;
// una misma sesión tiene las dos (Figura 3), y el color solo no basta (RNF-04).
describe('modo de la palabra en la barra superior (pedido n.º 10)', () => {
  const palabra = { id: '八', number: 2, simplified: '八', pinyin: 'bā', definition: 'ocho', level: 1 as const, lesson: 1, characters: ['八'] };
  const comun = {
    palabra,
    indice: 0,
    progreso: { actual: 1, total: 2 },
    pasos: { total: 1, actual: 1, nombre: 'De memoria' },
    herramientas: [],
    onSalir: () => undefined,
    onVerTrazos: () => undefined,
    onPista: () => undefined,
    onDiccionario: () => undefined, onAudio: () => undefined, onNoLaSe: () => undefined,
  };
  const modo = (view: HTMLElement): string | null | undefined => view.querySelector('header .mz-modo')?.textContent;

  it('una palabra nueva dice «Aprendizaje»', () => {
    expect(modo(trazoView({ ...comun, tipo: 'new', stage: 'contorno' }).view)).toBe('Aprendizaje');
  });

  it('un repaso dice «Repaso», también si se reaprende en el contorno', () => {
    expect(modo(trazoView({ ...comun, tipo: 'review', stage: 'lienzo' }).view)).toBe('Repaso');
    expect(modo(trazoView({ ...comun, tipo: 'review', stage: 'contorno' }).view)).toBe('Repaso');
  });

  it('no muestra la etapa bajo las barras de progreso en ninguna etapa', () => {
    for (const tipo of ['new', 'review'] as const) {
      for (const stage of ['guia', 'contorno', 'lienzo'] as const) {
        const view = trazoView({ ...comun, tipo, stage }).view;
        expect(view.querySelector('.mz-rotulo-etapa')).toBeNull();
        expect(view.textContent).not.toContain('De memoria');
        expect(view.textContent).not.toContain('Contorno');
      }
    }
    // La barra superior sí sigue diciendo el modo.
    expect(trazoView({ ...comun, tipo: 'new', stage: 'contorno' }).view.querySelector('header .mz-modo')?.textContent).toBe('Aprendizaje');
  });

  it('la presentación es parte del aprendizaje', () => {
    const { view } = presentacionView({ palabra, piezas: [], progreso: { actual: 1, total: 3 }, pasos: { total: 4, actual: 1, nombre: 'Presentación' }, onSalir: () => undefined, onYaMeLaSe: () => undefined, onEmpezar: () => undefined });
    expect(modo(view)).toBe('Aprendizaje');
  });

  it('la presentación contrae el significado por carácter hasta que se solicita', () => {
    const piezas = [{ character: '八', data: { strokes: [], medians: [], radical: '八', radicalMeaning: 'ocho', etymology: { type: 'pictographic' as const, hint: 'Dos partes separadas' } } }];
    const { view, modelos } = presentacionView({ palabra, piezas, progreso: { actual: 1, total: 3 }, pasos: { total: 4, actual: 1, nombre: 'Presentación' }, onSalir: () => undefined, onYaMeLaSe: () => undefined, onEmpezar: () => undefined });
    expect(modelos).toHaveLength(1);
    const detalles = view.querySelector<HTMLElement>('.mz-caracteres')?.parentElement;
    const botonSignificado = view.querySelector<HTMLButtonElement>('.mz-sesion__ver-significado');
    expect(botonSignificado?.textContent).toBe('Ver significado por carácter');
    expect(botonSignificado?.getAttribute('aria-expanded')).toBe('false');
    expect(detalles?.hidden).toBe(true);
    botonSignificado?.click();
    expect(botonSignificado?.getAttribute('aria-expanded')).toBe('true');
    expect(detalles?.hidden).toBe(false);
    expect(view.textContent).toContain('Radical 八 · ocho');
    expect(view.textContent).toContain('Origen');
    expect(view.textContent).toContain('Dos partes separadas');
  });
});

// Pedido del autor al cerrar el sprint 5: en el lienzo en blanco la palabra se escribe de memoria, así
// que la consigna solo da el pinyin y el significado, como en el repaso (HU-04). Penpot muestra el
// carácter («Aprendizaje 4 · en blanco»; propuesta n.º 24).
describe('consigna del lienzo en blanco (pedido del autor, sprint 5)', () => {
  const palabra = { id: '八', number: 2, simplified: '八', pinyin: 'bā', definition: 'ocho', level: 1 as const, lesson: 1, characters: ['八'] };
  const comun = {
    palabra, indice: 0, progreso: { actual: 1, total: 2 }, pasos: { total: 4, actual: 4, nombre: 'En blanco' }, herramientas: [],
    onSalir: () => undefined, onVerTrazos: () => undefined, onPista: () => undefined, onDiccionario: () => undefined, onAudio: () => undefined, onNoLaSe: () => undefined,
  };
  const hanzi = (view: HTMLElement): number => view.querySelectorAll('.mz-consigna__hanzi').length;

  it('una palabra nueva en blanco no muestra el carácter, pero sí el pinyin y el significado', () => {
    const { view } = trazoView({ ...comun, tipo: 'new', stage: 'lienzo' });
    expect(hanzi(view)).toBe(0);
    expect(view.textContent).toContain('bā');
    expect(view.textContent).toContain('ocho');
  });

  it('en la guía y el contorno el carácter sigue a la vista', () => {
    expect(hanzi(trazoView({ ...comun, tipo: 'new', stage: 'guia' }).view)).toBe(1);
    expect(hanzi(trazoView({ ...comun, tipo: 'new', stage: 'contorno' }).view)).toBe(1);
  });
});
