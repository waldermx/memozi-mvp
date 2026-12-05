// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '../../../../src/domain/settings';
import type { StudySession } from '../../../../src/domain/session';
import { es } from '../../../../src/i18n/es';
import { format } from '../../../../src/i18n/format';
import { ajustesDeEleccion, CARACTER_BIENVENIDA, crearBienvenida } from '../../../../src/ui/controladores/bienvenida';
import type { Pantalla } from '../../../../src/ui/controladores/navegacion';
import { MENSAJE_MS } from '../../../../src/ui/controladores/respaldo';
import { botonCon, esperarPromesas, montarFalso, prepararDom, TRAZOS } from './ayudas';

// HU-08 y Figura 2 (H-13 y ADR-0052): bienvenida, práctica guiada y sugerencia de instalar.
const NOW = Date.parse('2026-12-04T12:00:00.000Z');

describe('ajustes elegidos en la bienvenida (HU-08, Tabla 9)', () => {
  it('sin elegir nada, guarda los predeterminados', () => {
    expect(ajustesDeEleccion({ practiceLevels: [2], pace: 'intensivo', theme: 'pop', mode: 'oscuro' }, false, NOW)).toBe(DEFAULT_SETTINGS);
  });

  it('guarda lo elegido con su fecha, y los niveles sin repetir y en orden (ADR-0042)', () => {
    const s = ajustesDeEleccion({ practiceLevels: [3, 1, 3], pace: 'intensivo', theme: 'te', mode: 'oscuro' }, true, NOW);
    expect(s.practiceLevels).toEqual([1, 3]);
    expect(s.pace).toBe('intensivo');
    expect(s.theme).toBe('te');
    expect(s.mode).toBe('oscuro');
    expect(s.updatedAtMs.pace).toBe(NOW);
  });

  it('admite quedarse sin niveles en práctica', () => {
    expect(ajustesDeEleccion({ ...DEFAULT_SETTINGS, practiceLevels: [] }, true, NOW).practiceLevels).toEqual([]);
  });
});

function montar(p: { importar?: () => Promise<{ ok: true; added: number } | { ok: false; error: 'formato-invalido' }> } = {}) {
  const root = document.createElement('main');
  document.body.append(root);
  const pantalla: Pantalla = { pintar: (...n) => { root.replaceChildren(...n); }, mostrar: (c) => { root.replaceChildren(c); } };
  const saveSettings = vi.fn((_s: Settings) => Promise.resolve());
  const fijar = vi.fn();
  const mostrar = vi.fn();
  const alInicio = vi.fn(() => Promise.resolve());
  const previsualizar = vi.fn();
  const aplicarGuardados = vi.fn(() => Promise.resolve(DEFAULT_SETTINGS));
  const sesiones: StudySession[] = [];
  let alTerminarSesion: (() => Promise<void>) | undefined;
  const m = montarFalso();
  const bienvenida = crearBienvenida({
    progress: { saveSettings },
    clock: { nowMs: () => NOW },
    raiz: document.documentElement,
    atras: { fijar },
    pantalla,
    apariencia: { aplicarGuardados, previsualizar },
    characterData: (c) => (c === CARACTER_BIENVENIDA ? TRAZOS : undefined),
    montar: m.montar,
    respaldo: {
      origenImportar: (alTexto) => ({ tipo: 'selector', onPulsar: () => { void alTexto('respaldo'); } }),
      importar: p.importar ?? (() => Promise.resolve({ ok: true, added: 3 })),
    },
    mensajes: { mostrar },
    instalacion: { disponible: () => false, instalar: vi.fn() },
    pedirPersistencia: () => Promise.resolve(true),
    correrSesion: (s, alTerminar) => { sesiones.push(s); alTerminarSesion = alTerminar; return Promise.resolve(); },
    alInicio,
  });
  return { root, bienvenida, saveSettings, fijar, mostrar, alInicio, previsualizar, aplicarGuardados, sesiones, montados: m.montados, alTerminar: () => alTerminarSesion };
}

describe('bienvenida (Penpot «Bienvenida 1 a 3»)', () => {
  beforeEach(prepararDom);

  it('la primera pantalla anima 学 y el Atrás del sistema sale de la app', () => {
    const m = montar();
    m.bienvenida.mostrar(1);
    expect(m.montados).toEqual([CARACTER_BIENVENIDA]);
    expect(m.fijar).toHaveBeenLastCalledWith(null);
    expect(m.root.textContent).toContain(es.bienvenida.titulo);
  });

  it('«Siguiente» avanza y el Atrás del sistema regresa un paso (ADR-0033)', () => {
    const m = montar();
    m.bienvenida.mostrar(1);
    botonCon(m.root, es.bienvenida.siguiente).click();
    expect(m.root.textContent).toContain(es.bienvenida.nivelTitulo);
    const atras = m.fijar.mock.lastCall?.[0] as (() => void) | null;
    expect(atras).toBeTypeOf('function');
    atras?.();
    expect(m.root.textContent).toContain(es.bienvenida.titulo);
  });

  it('«Saltar» sin elegir nada guarda los predeterminados y va a Inicio', async () => {
    const m = montar();
    m.bienvenida.mostrar(2);
    botonCon(m.root, es.bienvenida.saltar).click();
    await esperarPromesas();
    expect(m.saveSettings).toHaveBeenCalledWith(DEFAULT_SETTINGS);
    expect(m.alInicio).toHaveBeenCalledOnce();
  });

  it('elegir un tema lo previsualiza; «Empezar» guarda, aplica y lanza la práctica guiada con 一', async () => {
    const m = montar();
    m.bienvenida.mostrar(3);
    const te = [...m.root.querySelectorAll('input')].find((i) => i.value === 'te');
    if (te === undefined) throw new Error('Missing theme option');
    te.click();
    expect(m.previsualizar).toHaveBeenCalledWith('te', DEFAULT_SETTINGS.mode);
    botonCon(m.root, es.bienvenida.empezar).click();
    await esperarPromesas();
    expect(m.saveSettings.mock.calls[0]?.[0]).toMatchObject({ theme: 'te' });
    expect(m.aplicarGuardados).toHaveBeenCalled();
    expect(m.sesiones[0]?.queue).toEqual([{ wordId: '一', kind: 'new', helpStage: 'guia' }]);
  });

  it('Figura 2: al terminar la práctica guiada sugiere instalar y dice si el almacenamiento es persistente', async () => {
    const m = montar();
    m.bienvenida.mostrar(3);
    botonCon(m.root, es.bienvenida.empezar).click();
    await esperarPromesas();
    await m.alTerminar()?.();
    expect(m.root.textContent).toContain(es.bienvenida.instalarTitulo);
    expect(m.root.textContent).toContain(es.bienvenida.persistente);
    botonCon(m.root, es.bienvenida.irInicio).click();
    expect(m.alInicio).toHaveBeenCalledOnce();
  });

  it('I-2: un respaldo válido entra directo a Inicio y confirma cuántos repasos trajo', async () => {
    const m = montar();
    m.bienvenida.mostrar(1);
    botonCon(m.root, es.bienvenida.importar).click();
    await esperarPromesas();
    expect(m.alInicio).toHaveBeenCalledOnce();
    expect(m.mostrar).toHaveBeenCalledWith(format(es.respaldo.importado, { n: 3 }), { duracionMs: MENSAJE_MS });
  });

  it('I-2: un respaldo inválido avisa y se queda en la bienvenida', async () => {
    const m = montar({ importar: () => Promise.resolve({ ok: false, error: 'formato-invalido' }) });
    m.bienvenida.mostrar(1);
    botonCon(m.root, es.bienvenida.importar).click();
    await esperarPromesas();
    expect(m.alInicio).not.toHaveBeenCalled();
    expect(m.mostrar).toHaveBeenCalledWith(es.respaldo.errorFormato, { aviso: true });
  });
});
