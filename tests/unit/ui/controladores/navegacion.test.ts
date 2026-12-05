// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { es } from '../../../../src/i18n/es';
import { crearPantalla } from '../../../../src/ui/controladores/navegacion';
import { botonCon, prepararDom } from './ayudas';

// Figura 1 y ADR-0033 (H-13 y ADR-0052): la barra inferior y lo que hace el Atrás del sistema.
function montar(): { root: HTMLElement; fijar: ReturnType<typeof vi.fn>; mostrarMensaje: ReturnType<typeof vi.fn>; apartarDe: ReturnType<typeof vi.fn>; subir: ReturnType<typeof vi.fn>; destinos: Record<'inicio' | 'diccionario' | 'avances' | 'cuenta', ReturnType<typeof vi.fn>>; pantalla: ReturnType<typeof crearPantalla> } {
  const root = document.createElement('main');
  document.body.append(root);
  const fijar = vi.fn();
  const mostrarMensaje = vi.fn();
  const apartarDe = vi.fn();
  const subir = vi.fn();
  const destinos = { inicio: vi.fn(), diccionario: vi.fn(), avances: vi.fn(), cuenta: vi.fn() };
  const pantalla = crearPantalla({ root, raiz: document.documentElement, atras: { fijar }, mensajes: { mostrar: mostrarMensaje, apartarDe }, destinos, subir });
  return { root, fijar, mostrarMensaje, apartarDe, subir, destinos, pantalla };
}

describe('pantallas y barra inferior (Figura 1)', () => {
  beforeEach(prepararDom);

  it('pinta el contenido con la barra y marca la pestaña activa', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), 'avances');
    const barra = m.root.querySelector('nav');
    expect(barra?.getAttribute('aria-label')).toBe(es.nav.principal);
    expect(barra?.querySelector('[aria-current="page"]')?.textContent).toBe(es.nav.avances);
    expect(document.documentElement.dataset['vista']).toBe('app');
  });

  it('cada destino de la barra abre su pantalla', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), 'inicio');
    botonCon(m.root, es.nav.diccionario).click();
    botonCon(m.root, es.nav.cuenta).click();
    expect(m.destinos.diccionario).toHaveBeenCalledOnce();
    expect(m.destinos.cuenta).toHaveBeenCalledOnce();
  });

  it('una pantalla sin pestaña no lleva barra', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), null);
    expect(m.root.querySelector('nav')).toBeNull();
  });

  it('pedido n.º 27: cada pantalla empieza arriba y retira el mensaje anterior (ADR-0022)', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), 'inicio');
    expect(m.subir).toHaveBeenCalledOnce();
    expect(m.mostrarMensaje).toHaveBeenCalledWith(null);
    expect(m.apartarDe).toHaveBeenCalledWith(null);
  });
});

describe('Atrás del sistema (ADR-0033)', () => {
  beforeEach(prepararDom);

  it('desde Inicio o una pantalla sin pestaña, sale de la app', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), 'inicio');
    m.pantalla.mostrar(document.createElement('section'), null);
    expect(m.fijar.mock.calls).toEqual([[null], [null]]);
  });

  it('desde otra pestaña vuelve a Inicio', () => {
    const m = montar();
    m.pantalla.mostrar(document.createElement('section'), 'cuenta');
    expect(m.fijar).toHaveBeenCalledWith(m.destinos.inicio);
  });

  it('con «volver», hace lo mismo que el botón de la pantalla', () => {
    const m = montar();
    const volver = vi.fn();
    m.pantalla.mostrar(document.createElement('section'), 'diccionario', volver);
    expect(m.fijar).toHaveBeenCalledWith(volver);
  });

  it('pintar sin barra no cambia el Atrás', () => {
    const m = montar();
    m.pantalla.pintar(document.createElement('section'));
    expect(m.fijar).not.toHaveBeenCalled();
    expect(m.subir).toHaveBeenCalledOnce();
  });
});
