import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { aviso } from './componentes';
import { h } from './dom';

/** Vistas de la interfaz. Cada una devuelve un elemento y conecta sus acciones por callback. */

export function homeView(p: {
  pendientes: number;
  nuevas: number;
  proximoRepaso: string | null;
  onEmpezar: () => void;
  onLecciones: () => void;
  puedeEmpezar: boolean;
}): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-inicio' },
    h('h1', { id: 'titulo-inicio' }, es.inicio.titulo),
    h('p', {}, format(es.inicio.pendientes, { n: p.pendientes })),
    h('p', {}, format(es.inicio.nuevas, { n: p.nuevas })),
    p.puedeEmpezar
      ? h('button', { type: 'button', class: 'primario', onclick: p.onEmpezar }, es.inicio.empezar)
      : h('p', {}, es.inicio.sinPendientes),
    // ADR-0023, regla 4: la regla del diccionario se explica antes de empezar la sesión.
    p.puedeEmpezar ? h('p', { class: 'mz-ayuda' }, es.inicio.notaDiccionario) : null,
    p.proximoRepaso !== null ? h('p', {}, format(es.inicio.proximoRepaso, { fecha: p.proximoRepaso })) : null,
    h('button', { type: 'button', onclick: p.onLecciones }, es.inicio.lecciones),
  );
}

export function summaryView(p: { reviewed: number; newWords: number; firstTryCorrect: number; nextDueText: string | null; onVolver: () => void }): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-resumen' },
    h('h1', { id: 'titulo-resumen' }, es.resumen.titulo),
    h('p', {}, format(es.resumen.repasadas, { n: p.reviewed })),
    h('p', {}, format(es.resumen.nuevas, { n: p.newWords })),
    h('p', {}, format(es.resumen.aciertos, { n: p.firstTryCorrect })),
    p.nextDueText !== null ? h('p', {}, format(es.resumen.proximo, { fecha: p.nextDueText })) : h('p', {}, es.resumen.sinProximo),
    h('button', { type: 'button', class: 'primario', onclick: p.onVolver }, es.resumen.volver),
  );
}

export type Tab = 'inicio' | 'diccionario' | 'avances' | 'cuenta';

export interface OverviewView {
  readonly total: number;
  readonly aprendidas: number;
  readonly porRepasar: number;
  readonly nuevas: number;
  readonly actividad: readonly { readonly dia: string; readonly repasos: number }[];
}

export function avancesView(o: OverviewView): HTMLElement {
  const maximo = Math.max(1, ...o.actividad.map((d) => d.repasos));
  const total = o.actividad.reduce((s, d) => s + d.repasos, 0);
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-avances' },
    h('h1', { id: 'titulo-avances' }, es.avances.titulo),
    h('p', {}, format(es.avances.total, { n: o.total })),
    h('ul', { class: 'resumen-avances' }, h('li', {}, format(es.avances.aprendidas, { n: o.aprendidas })), h('li', {}, format(es.avances.porRepasar, { n: o.porRepasar })), h('li', {}, format(es.avances.nuevas, { n: o.nuevas }))),
    h('h2', {}, es.avances.actividad),
    total === 0
      ? h('p', {}, es.avances.sinActividad)
      : h(
          'ol',
          { class: 'actividad' },
          ...o.actividad.map((d) =>
            h(
              'li',
              {},
              h('span', { class: 'barra-actividad', style: `width:${String(Math.round((d.repasos / maximo) * 100))}%` }),
              ' ',
              format(es.avances.dia, { fecha: d.dia, n: d.repasos }),
            ),
          ),
        ),
  );
}

export function cuentaView(p: { onAjustes: () => void; onRespaldo: () => void }): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-cuenta' },
    h('h1', { id: 'titulo-cuenta' }, es.cuenta.titulo),
    h('p', {}, es.cuenta.sinCuenta),
    h('button', { type: 'button', onclick: p.onAjustes }, es.cuenta.ajustes),
    h('button', { type: 'button', onclick: p.onRespaldo }, es.cuenta.respaldo),
  );
}

export function ajustesView(p: {
  ritmo: string;
  tema: string;
  mano: string;
  tamano: string;
  onCambio: (campo: 'ritmo' | 'tema' | 'mano' | 'tamano', valor: string) => void;
}): HTMLElement {
  const opciones = (campo: 'ritmo' | 'tema' | 'mano' | 'tamano', actual: string, lista: readonly [string, string][]): HTMLElement =>
    h(
      'fieldset',
      {},
      h('legend', {}, { ritmo: es.ajustes.ritmo, tema: es.ajustes.tema, mano: es.ajustes.mano, tamano: es.ajustes.tamano }[campo]),
      ...lista.map(([valor, texto]) =>
        h(
          'label',
          { class: 'opcion' },
          h('input', { type: 'radio', name: campo, value: valor, checked: actual === valor, onchange: () => { p.onCambio(campo, valor); } }),
          ' ',
          texto,
        ),
      ),
    );
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-ajustes' },
    h('h1', { id: 'titulo-ajustes' }, es.ajustes.titulo),
    opciones('ritmo', p.ritmo, [['relajado', es.ajustes.relajado], ['estandar', es.ajustes.estandar], ['intensivo', es.ajustes.intensivo]]),
    opciones('tema', p.tema, [['calma', es.ajustes.calma], ['calma-oscuro', es.ajustes.calmaOscuro]]),
    opciones('mano', p.mano, [['derecha', es.ajustes.derecha], ['izquierda', es.ajustes.izquierda]]),
    opciones('tamano', p.tamano, [['normal', es.ajustes.normal], ['grande', es.ajustes.grande], ['muy-grande', es.ajustes.muyGrande]]),
  );
}

export function respaldoView(p: {
  avisoAntiguo: boolean;
  onExportar: () => void;
  onImportar: (archivo: File) => void;
}): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-respaldo' },
    h('h1', { id: 'titulo-respaldo' }, es.respaldo.titulo),
    h('p', {}, es.respaldo.descripcion),
    // Penpot «Aviso y banner»: el recordatorio de respaldo es permanente, no un mensaje (ADR-0022).
    p.avisoAntiguo ? aviso(es.respaldo.aviso) : null,
    h('button', { type: 'button', class: 'primario', onclick: p.onExportar }, es.respaldo.exportar),
    h('label', { class: 'boton-archivo' }, es.respaldo.importar, h('input', { type: 'file', accept: 'application/json,.json', onchange: (ev: Event) => { const f = (ev.target as HTMLInputElement).files?.[0]; if (f !== undefined) { p.onImportar(f); } } })),
  );
}

export function bienvenidaView(p: { paso: 1 | 2 | 3; onSiguiente: () => void; onOmitir: () => void; onRitmo: (ritmo: 'relajado' | 'estandar' | 'intensivo') => void; onTerminar: () => void }): HTMLElement {
  const cabecera = h('p', { class: 'progreso-bienvenida' }, `${String(p.paso)} / 3`);
  if (p.paso === 1) {
    return h('section', { class: 'pantalla' }, cabecera, h('h1', {}, es.bienvenida.titulo), h('p', {}, es.bienvenida.texto), h('button', { type: 'button', class: 'primario', onclick: p.onSiguiente }, es.bienvenida.continuar), h('button', { type: 'button', onclick: p.onOmitir }, es.bienvenida.omitir));
  }
  if (p.paso === 2) {
    return h(
      'section',
      { class: 'pantalla' },
      cabecera,
      h('h1', {}, es.bienvenida.ritmoTitulo),
      h('p', {}, es.bienvenida.ritmoAyuda),
      h('button', { type: 'button', onclick: () => { p.onRitmo('relajado'); } }, es.ajustes.relajado),
      h('button', { type: 'button', onclick: () => { p.onRitmo('estandar'); } }, es.ajustes.estandar),
      h('button', { type: 'button', onclick: () => { p.onRitmo('intensivo'); } }, es.ajustes.intensivo),
    );
  }
  return h('section', { class: 'pantalla' }, cabecera, h('h1', {}, es.bienvenida.guiadaTitulo), h('p', {}, es.bienvenida.guiadaTexto), h('button', { type: 'button', class: 'primario', onclick: p.onTerminar }, es.bienvenida.terminar));
}
