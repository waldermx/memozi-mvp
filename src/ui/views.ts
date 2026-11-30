import { es } from '../i18n/es';
import { format, plural } from '../i18n/format';
import { aviso, boton, icono, tarjeta } from './componentes';
import { h } from './dom';

/** Vistas de la interfaz. Cada una devuelve un elemento y conecta sus acciones por callback. */

/** Una cifra de Penpot: el número grande y su etiqueta, leídos juntos («12 repasos pendientes»). */
function cifra(n: number, forma: { readonly uno: string; readonly varios: string }, destacada = false): HTMLElement {
  const [numero = '', ...resto] = plural(n, forma).split(' ');
  return h(
    'p',
    { class: destacada ? 'mz-cifra mz-cifra--destacada' : 'mz-cifra' },
    h('span', { class: 'mz-cifra__valor' }, numero),
    ' ',
    h('span', { class: 'mz-cifra__texto' }, resto.join(' ')),
  );
}

/**
 * Penpot «Inicio» y «Inicio · todo al día» (HU-03). Con algo pendiente: el resumen de hoy y
 * «Empezar sesión». Sin nada: cuándo vence el siguiente repaso y, si quedan palabras sin empezar,
 * «Aprender caracteres nuevos» (ADR-0026). La racha y los últimos aprendidos llegan con HU-09.
 */
export function homeView(p: {
  pendientes: number;
  nuevas: number;
  /** «mañana a las 08:30», o null si no hay nada programado. */
  siguiente: string | null;
  puedeAprenderMas: boolean;
  onEmpezar: () => void;
  onAprenderMas: () => void;
  onDiccionario?: () => void;
}): HTMLElement {
  const alDia = p.pendientes + p.nuevas === 0;
  const cuerpo = alDia
    ? h(
        'div',
        { class: 'mz-al-dia' },
        h('span', { class: 'mz-al-dia__marca' }, icono('check')),
        h('h2', { class: 'mz-al-dia__titulo' }, es.inicio.todoAlDia),
        h('p', { class: 'mz-t-cuerpo mz-ayuda' }, p.siguiente === null ? es.inicio.sinPendientes : format(es.inicio.siguiente, { cuando: p.siguiente })),
        p.puedeAprenderMas ? boton({ texto: es.inicio.aprenderNuevas, variante: 'secundario', onClick: p.onAprenderMas }) : null,
      )
    : h(
        'div',
        { class: 'mz-inicio__cuerpo' },
        tarjeta(
          { rotulo: es.inicio.hoy, acento: true },
          h('div', { class: 'mz-cifras' }, cifra(p.pendientes, es.inicio.repasos), cifra(p.nuevas, es.inicio.nuevas)),
        ),
        // ADR-0023, regla 4: la regla del diccionario se explica antes de empezar la sesión.
        h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.inicio.notaDiccionario),
        h('button', { type: 'button', class: 'mz-enlace', onclick: () => { p.onDiccionario?.(); } }, es.inicio.verDiccionario),
      );
  return h(
    'section',
    { class: 'mz-pantalla mz-inicio', 'aria-labelledby': 'titulo-inicio' },
    h('h1', { id: 'titulo-inicio', class: 'mz-t-titulo-de-panel' }, es.inicio.titulo),
    cuerpo,
    alDia ? null : h('div', { class: 'mz-sesion__pie' }, boton({ texto: es.inicio.empezar, variante: 'primario', onClick: p.onEmpezar })),
  );
}

/**
 * Penpot «Resumen de sesión» (HU-07, §3.5): lo logrado, sin culpa ni comparaciones, y una sola
 * acción. Las repasadas y las nuevas van por separado.
 */
export function summaryView(p: {
  reviewed: number;
  newWords: number;
  firstTryCorrect: number;
  nuevas: readonly { readonly simplified: string; readonly pinyin: string }[];
  /** «mañana a las 08:30», o null si no hay nada programado. */
  proximo: string | null;
  onVolver: () => void;
}): HTMLElement {
  return h(
    'section',
    { class: 'mz-pantalla mz-resumen', 'aria-labelledby': 'titulo-resumen' },
    h('h1', { id: 'titulo-resumen', class: 'mz-t-titulo-de-panel' }, es.resumen.titulo),
    h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.resumen.animo),
    h(
      'div',
      { class: 'mz-cifras mz-cifras--tres', role: 'group', 'aria-label': es.resumen.cifras },
      cifra(p.reviewed, es.resumen.repasadas),
      cifra(p.firstTryCorrect, es.resumen.aciertos, true),
      cifra(p.newWords, es.resumen.nuevas),
    ),
    p.nuevas.length > 0
      ? tarjeta(
          { rotulo: es.resumen.nuevasDeHoy },
          h(
            'ul',
            { class: 'mz-nuevas', 'aria-label': es.resumen.nuevasDeHoy },
            ...p.nuevas.map((w) => h('li', { class: 'mz-nuevas__palabra' }, h('span', { class: 'mz-nuevas__hanzi', lang: 'zh-Hans' }, w.simplified), h('span', { class: 'mz-nuevas__pinyin' }, w.pinyin))),
          ),
        )
      : null,
    tarjeta({ rotulo: es.resumen.proximo }, h('p', { class: 'mz-t-valor-destacado mz-proximo' }, p.proximo ?? es.resumen.sinProximo)),
    h('div', { class: 'mz-sesion__pie' }, boton({ texto: es.resumen.volver, variante: 'primario', onClick: p.onVolver })),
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
