// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { aviso, barraSuperior, boton, dialogo, botonHerramienta, botonIcono, casilla, chip, icono, indicadorPasos, navegacion, sello, tarjeta } from '../../../src/ui/componentes';
import { ICON_PATHS } from '../../../src/ui/componentes/iconos-datos';

// ADR-0020: cada componente de Penpot es una función con su clase mz-*; RNF-04: nombre accesible
// en todo control y objetivos de 48 px (la medida la fija el CSS y la comprueba axe en las E2E).
describe('componentes de Penpot (ADR-0020, RNF-04)', () => {
  it('icono: los 25 íconos de Penpot, decorativos por defecto', () => {
    expect(Object.keys(ICON_PATHS)).toHaveLength(25);
    const svg = icono('undo');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.querySelectorAll('path')).toHaveLength(ICON_PATHS.undo.length);
  });

  it('dialogo: <dialog> nativo con nombre accesible (ADR-0025)', () => {
    const d = dialogo({ etiqueta: '¿Abrir el diccionario?' }, 'Texto');
    expect(d.tagName).toBe('DIALOG');
    expect(d.className).toBe('mz-dialogo');
    expect(d.getAttribute('aria-label')).toBe('¿Abrir el diccionario?');
    expect(d.textContent).toBe('Texto');
  });

  it('boton: primario y secundario con su texto y acción', () => {
    const onClick = vi.fn();
    const b = boton({ texto: 'Empezar', variante: 'primario', onClick });
    expect(b.className).toBe('mz-boton mz-boton--primario');
    expect(b.type).toBe('button');
    b.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('botonIcono: el nombre accesible sale de la etiqueta', () => {
    const b = botonIcono({ icono: 'x', etiqueta: 'Salir', onClick: () => undefined });
    expect(b.getAttribute('aria-label')).toBe('Salir');
    expect(b.querySelector('svg')).not.toBeNull();
  });

  it('botonHerramienta: ícono y rótulo visibles; los conmutadores exponen aria-pressed', () => {
    const b = botonHerramienta({ icono: 'eye', texto: 'Pinyin', presionado: true, onClick: () => undefined });
    expect(b.className).toBe('mz-herramienta');
    expect(b.textContent).toBe('Pinyin');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(botonHerramienta({ icono: 'undo', texto: 'Deshacer', onClick: () => undefined }).hasAttribute('aria-pressed')).toBe(false);
  });

  it('barraSuperior: cerrar, barra de progreso con valores y contador «8 / 20»', () => {
    const onCerrar = vi.fn();
    const bar = barraSuperior({ actual: 8, total: 20, etiquetaCerrar: 'Salir', etiquetaProgreso: 'Palabra 8 de 20', onCerrar });
    const progress = bar.querySelector('[role="progressbar"]');
    expect(progress?.getAttribute('aria-valuenow')).toBe('8');
    expect(progress?.getAttribute('aria-valuemax')).toBe('20');
    expect(progress?.getAttribute('aria-label')).toBe('Palabra 8 de 20');
    expect(bar.querySelector('.mz-barra-superior__cuenta')?.textContent).toBe('8 / 20');
    bar.querySelector('button')?.click();
    expect(onCerrar).toHaveBeenCalledOnce();
  });

  it('indicadorPasos: un segmento por paso, los hechos marcados y el actual anunciado', () => {
    const ind = indicadorPasos({ total: 4, actual: 2, etiqueta: 'Paso 2 de 4: Trazos guía' });
    const segs = ind.querySelectorAll('.mz-pasos__segmento');
    expect(segs).toHaveLength(4);
    expect([...segs].map((s) => s.classList.contains('mz-pasos__segmento--hecho'))).toEqual([true, true, false, false]);
    expect(ind.getAttribute('aria-label')).toBe('Paso 2 de 4: Trazos guía');
  });

  it('HU-02: el aviso es ámbar con ícono y texto, y se anuncia', () => {
    const a = aviso('Trazo equivocado');
    expect(a.className).toBe('mz-aviso');
    expect(a.getAttribute('role')).toBe('status');
    expect(a.querySelector('svg')).not.toBeNull();
    expect(a.textContent).toBe('Trazo equivocado');
  });

  it('casilla: hanzi, pinyin y estado con texto accesible, no solo con el ícono', () => {
    const onClick = vi.fn();
    const c = casilla({ hanzi: '好', pinyin: 'hǎo', estado: 'aprendido', etiquetaEstado: 'Aprendido', onClick });
    expect(c.classList.contains('mz-casilla--aprendido')).toBe(true);
    expect(c.querySelector('[lang="zh-Hans"]')?.textContent).toBe('好');
    expect(c.getAttribute('aria-label')).toBe('好 hǎo, Aprendido');
    c.click();
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('chip: filtro con aria-pressed y marca cuando está elegido', () => {
    const on = chip({ texto: 'HSK 1', elegido: true, onClick: () => undefined });
    expect(on.getAttribute('aria-pressed')).toBe('true');
    expect(on.querySelector('svg')).not.toBeNull();
    expect(chip({ texto: 'HSK 2', elegido: false, onClick: () => undefined }).querySelector('svg')).toBeNull();
  });

  it('tarjeta: rótulo y contenido; variante de acento', () => {
    const t = tarjeta({ rotulo: 'Definición', acento: true }, 'Siempre');
    expect(t.className).toBe('mz-tarjeta mz-tarjeta--acento');
    expect(t.querySelector('.mz-tarjeta__rotulo')?.textContent).toBe('Definición');
    expect(t.textContent).toContain('Siempre');
  });

  it('navegacion: cuatro destinos con ícono y aria-current en el activo (Figura 1)', () => {
    const go = vi.fn();
    const nav = navegacion({
      etiqueta: 'Navegación principal',
      activa: 'diccionario',
      destinos: [
        { id: 'inicio', texto: 'Inicio', icono: 'home', onClick: go },
        { id: 'diccionario', texto: 'Diccionario', icono: 'dict', onClick: go },
        { id: 'avances', texto: 'Avances', icono: 'chart', onClick: go },
        { id: 'cuenta', texto: 'Cuenta', icono: 'user', onClick: go },
      ],
    });
    const buttons = nav.querySelectorAll('button');
    expect(buttons).toHaveLength(4);
    expect(buttons[1]?.getAttribute('aria-current')).toBe('page');
    expect(buttons[0]?.hasAttribute('aria-current')).toBe(false);
  });

  it('sello: carácter en chino marcado con su idioma', () => {
    const s = sello('字');
    expect(s.getAttribute('lang')).toBe('zh-Hans');
    expect(s.className).toBe('mz-sello');
  });
});
