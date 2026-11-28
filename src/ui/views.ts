import { es } from '../i18n/es';
import { format } from '../i18n/format';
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
    p.proximoRepaso !== null ? h('p', {}, format(es.inicio.proximoRepaso, { fecha: p.proximoRepaso })) : null,
    h('button', { type: 'button', onclick: p.onLecciones }, es.inicio.lecciones),
  );
}

export interface LessonWord {
  readonly simplified: string;
  readonly pinyin: string;
  readonly definition: string;
}

export function lessonsView(lessons: readonly { number: number; words: readonly LessonWord[] }[], onVolver: () => void): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-lecciones' },
    h('h1', { id: 'titulo-lecciones' }, es.lecciones.titulo),
    ...lessons.map((lesson) =>
      h(
        'details',
        { open: lesson.number === 1 },
        h('summary', {}, format(es.lecciones.leccion, { n: lesson.number })),
        h(
          'ul',
          { class: 'palabras' },
          ...lesson.words.map((w) =>
            h('li', {}, h('span', { class: 'forma' }, w.simplified), ' ', h('span', { class: 'pinyin' }, w.pinyin), ' — ', w.definition),
          ),
        ),
      ),
    ),
    h('button', { type: 'button', onclick: onVolver }, es.lecciones.volver),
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

export interface SessionViewParams {
  readonly progreso: string;
  readonly tipo: 'new' | 'review';
  readonly etapa: string | null;
  readonly simplificado: string | null;
  readonly pinyin: string;
  readonly significado: string;
  readonly caracterInfo: string;
  readonly canvas: HTMLElement;
  readonly onVerOrden: () => void;
  readonly onSalir: () => void;
}

export function sessionView(p: SessionViewParams): HTMLElement {
  return h(
    'section',
    { class: 'pantalla sesion', 'aria-label': p.tipo === 'new' ? es.sesion.palabraNueva : es.sesion.repaso },
    h(
      'header',
      { class: 'cabecera-sesion' },
      h('span', {}, p.progreso),
      h('span', {}, p.tipo === 'new' ? es.sesion.palabraNueva : es.sesion.repaso),
    ),
    p.etapa !== null ? h('p', { class: 'etapa' }, p.etapa) : null,
    p.simplificado !== null ? h('p', { class: 'forma-grande', lang: 'zh-Hans' }, p.simplificado) : null,
    h('dl', { class: 'datos' }, h('dt', {}, es.sesion.pinyin), h('dd', { class: 'pinyin' }, p.pinyin), h('dt', {}, es.sesion.significado), h('dd', {}, p.significado)),
    h('p', { class: 'info-caracter' }, p.caracterInfo),
    h('p', { class: 'aviso-ambar', role: 'status', hidden: true }, `⚠ ${es.sesion.trazoEquivocado}`),
    h('div', { class: 'lienzo-wrap' }, p.canvas),
    h(
      'div',
      { class: 'acciones' },
      h('button', { type: 'button', onclick: p.onVerOrden }, es.sesion.verOrden),
      h('button', { type: 'button', onclick: p.onSalir }, es.sesion.salir),
    ),
  );
}

export type Tab = 'inicio' | 'diccionario' | 'avances' | 'cuenta';

/** Barra inferior de cuatro destinos (Figura 1). Se oculta durante la sesión. */
export function navBar(activa: Tab, on: Readonly<Record<Tab, () => void>>): HTMLElement {
  const item = (tab: Tab, texto: string): HTMLElement =>
    h('button', { type: 'button', 'aria-current': activa === tab ? 'page' : 'false', onclick: () => { on[tab](); } }, texto);
  return h(
    'nav',
    { class: 'barra', 'aria-label': es.nav.principal },
    item('inicio', es.nav.inicio),
    item('diccionario', es.nav.diccionario),
    item('avances', es.nav.avances),
    item('cuenta', es.nav.cuenta),
  );
}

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
    opciones('tema', p.tema, [['calma', es.ajustes.calma], ['calma-oscuro', es.ajustes.calmaOscuro], ['pop', es.ajustes.pop], ['te', es.ajustes.te]]),
    opciones('mano', p.mano, [['derecha', es.ajustes.derecha], ['izquierda', es.ajustes.izquierda]]),
    opciones('tamano', p.tamano, [['normal', es.ajustes.normal], ['grande', es.ajustes.grande], ['muy-grande', es.ajustes.muyGrande]]),
    h('p', { class: 'estado', role: 'status' }),
  );
}

export function respaldoView(p: {
  avisoAntiguo: boolean;
  mensaje: string | null;
  onExportar: () => void;
  onImportar: (archivo: File) => void;
}): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-respaldo' },
    h('h1', { id: 'titulo-respaldo' }, es.respaldo.titulo),
    h('p', {}, es.respaldo.descripcion),
    p.avisoAntiguo ? h('p', { class: 'aviso-ambar', role: 'status' }, `⚠ ${es.respaldo.aviso}`) : null,
    h('button', { type: 'button', class: 'primario', onclick: p.onExportar }, es.respaldo.exportar),
    h('label', { class: 'boton-archivo' }, es.respaldo.importar, h('input', { type: 'file', accept: 'application/json,.json', onchange: (ev: Event) => { const f = (ev.target as HTMLInputElement).files?.[0]; if (f !== undefined) { p.onImportar(f); } } })),
    p.mensaje !== null ? h('p', { role: 'status' }, p.mensaje) : null,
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

/** Diccionario: búsqueda y lecciones. Los resultados se pintan con resultadosDe(). */
export function dictionaryView(p: {
  lessons: readonly { number: number; words: readonly { id: string; simplified: string; pinyin: string; definition: string }[] }[];
  resultadosDe: (query: string) => HTMLElement[];
  onAbrir: (id: string) => void;
}): HTMLElement {
  const resultados = h('div', { class: 'resultados' });
  const lista = (words: readonly { id: string; simplified: string; pinyin: string; definition: string }[]): HTMLElement =>
    h(
      'ul',
      { class: 'palabras' },
      ...words.map((w) =>
        h('li', {}, h('button', { type: 'button', class: 'enlace-palabra', onclick: () => { p.onAbrir(w.id); } }, h('span', { class: 'forma' }, w.simplified), ' ', h('span', { class: 'pinyin' }, w.pinyin), ' — ', w.definition)),
      ),
    );
  const contenidoLecciones = p.lessons.map((lesson) =>
    h('details', { open: lesson.number === 1 }, h('summary', {}, format(es.lecciones.leccion, { n: lesson.number })), lista(lesson.words)),
  );
  const bloqueLecciones = h('div', { class: 'lecciones' }, ...contenidoLecciones);
  return h(
    'section',
    { class: 'pantalla', 'aria-labelledby': 'titulo-diccionario' },
    h('h1', { id: 'titulo-diccionario' }, es.lecciones.titulo),
    h(
      'label',
      { class: 'buscador' },
      h('span', {}, es.diccionario.buscar),
      h('input', {
        type: 'search',
        name: 'buscar',
        autocomplete: 'off',
        oninput: (ev: Event) => {
          const query = (ev.target as HTMLInputElement).value;
          resultados.replaceChildren(...p.resultadosDe(query));
          resultados.hidden = query.trim() === '';
          bloqueLecciones.hidden = query.trim() !== '';
        },
      }),
    ),
    resultados,
    bloqueLecciones,
  );
}

export function fichaView(p: {
  simplificado: string;
  pinyin: string;
  significado: string;
  canvases: readonly HTMLElement[];
  onVerOrden: () => void;
  onPracticar: () => void;
  onVolver: () => void;
}): HTMLElement {
  return h(
    'section',
    { class: 'pantalla', 'aria-label': es.diccionario.ficha },
    h('p', { class: 'forma-grande', lang: 'zh-Hans' }, p.simplificado),
    h('dl', { class: 'datos' }, h('dt', {}, es.sesion.pinyin), h('dd', { class: 'pinyin' }, p.pinyin), h('dt', {}, es.sesion.significado), h('dd', {}, p.significado)),
    h('div', { class: 'trazos-ficha' }, ...p.canvases),
    h('div', { class: 'acciones' }, h('button', { type: 'button', onclick: p.onVerOrden }, es.diccionario.verOrden), h('button', { type: 'button', onclick: p.onPracticar }, es.diccionario.practicar)),
    h('p', { class: 'info-caracter' }, es.diccionario.noRegistra),
    h('button', { type: 'button', onclick: p.onVolver }, es.diccionario.volver),
  );
}
