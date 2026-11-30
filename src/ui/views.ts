import { es } from '../i18n/es';
import { format, plural } from '../i18n/format';
import { aviso, barraProgreso, boton, casilla, icono, tarjeta, type EstadoPalabra } from './componentes';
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
 * «Aprender caracteres nuevos» (ADR-0026). Debajo, la racha y los últimos aprendidos (HU-09, ADR-0031).
 */
export function homeView(p: {
  pendientes: number;
  nuevas: number;
  /** «mañana a las 08:30», o null si no hay nada programado. */
  siguiente: string | null;
  puedeAprenderMas: boolean;
  /** Penpot «Inicio» (HU-09, ADR-0031): null si no hubo repasos en los últimos siete días. */
  racha: { readonly dias: number; readonly ultimosSiete: readonly boolean[] } | null;
  ultimos: readonly { readonly id: string; readonly hanzi: string; readonly pinyin: string; readonly estado: EstadoPalabra }[];
  onEmpezar: () => void;
  onAprenderMas: () => void;
  onAbrir: (id: string) => void;
}): HTMLElement {
  const alDia = p.pendientes + p.nuevas === 0;
  const racha =
    p.racha === null
      ? null
      : tarjeta(
          { rotulo: es.inicio.racha, region: true },
          h('p', { class: 'mz-racha' }, icono('flame'), h('span', { class: 'mz-racha__valor' }, plural(p.racha.dias, es.avances.dias))),
          h(
            'p',
            { class: 'mz-puntos', role: 'img', 'aria-label': format(es.inicio.puntos, { n: p.racha.ultimosSiete.filter(Boolean).length }) },
            ...p.racha.ultimosSiete.map((hecho) => h('span', { class: hecho ? 'mz-punto mz-punto--hecho' : 'mz-punto' })),
          ),
        );
  const ultimos =
    p.ultimos.length === 0
      ? null
      : tarjeta(
          { rotulo: es.inicio.ultimos, region: true },
          h(
            'ul',
            { class: 'mz-ultimos' },
            ...p.ultimos.map((w) => h('li', {}, casilla({ hanzi: w.hanzi, pinyin: w.pinyin, estado: w.estado, etiquetaEstado: es.estados[w.estado], onClick: () => { p.onAbrir(w.id); } }))),
          ),
        );
  const cuerpo = alDia
    ? h(
        'div',
        { class: 'mz-al-dia' },
        h('span', { class: 'mz-al-dia__marca' }, icono('check')),
        h('h2', { class: 'mz-al-dia__titulo' }, es.inicio.todoAlDia),
        h('p', { class: 'mz-t-cuerpo mz-ayuda' }, p.siguiente === null ? es.inicio.sinPendientes : format(es.inicio.siguiente, { cuando: p.siguiente })),
        p.puedeAprenderMas ? boton({ texto: es.inicio.aprenderNuevas, variante: 'secundario', onClick: p.onAprenderMas }) : null,
        racha,
        ultimos,
      )
    : h(
        'div',
        { class: 'mz-inicio__cuerpo' },
        tarjeta(
          { rotulo: es.inicio.hoy, acento: true },
          h('div', { class: 'mz-cifras' }, cifra(p.pendientes, es.inicio.repasos), cifra(p.nuevas, es.inicio.nuevas)),
        ),
        racha,
        ultimos,
        // Revisión del autor (ADR-0025): sin nota ni enlace al diccionario; está en la barra inferior y
        // su regla la explica el diálogo de confirmación.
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

export interface AvancesDatos {
  readonly niveles: readonly { readonly level: number; readonly total: number; readonly aprendidas: number; readonly porRepasar: number; readonly nuevas: number }[];
  readonly racha: number;
  /** Treinta días que terminan hoy (clave AAAA-MM-DD), del más antiguo al más reciente. */
  readonly actividad: readonly { readonly dia: string; readonly repasos: number }[];
  readonly prevision: readonly { readonly dia: string; readonly repasos: number }[];
  readonly aciertos: readonly { readonly desde: string; readonly hasta: string; readonly repasos: number; readonly aciertos: number }[];
}

/** Las claves AAAA-MM-DD son días locales: se formatean en UTC para no correrlas de día. */
const fechaDeClave = (dia: string): Date => new Date(`${dia}T12:00:00Z`);
const diaCorto = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const inicialDia = new Intl.DateTimeFormat('es-MX', { weekday: 'narrow', timeZone: 'UTC' });
/** Columna de la cuadrícula: lunes es 1 y domingo 7 (Penpot «Racha y actividad»). */
const columnaDia = (dia: string): number => ((fechaDeClave(dia).getUTCDay() + 6) % 7) + 1;

/** Texto que solo leen los lectores de pantalla (RNF-04: la gráfica no depende de la forma). */
function soloLector(texto: string): HTMLElement {
  return h('span', { class: 'mz-solo-lector' }, texto);
}

/** Barra vertical de Penpot: la altura es la proporción del máximo (CSSOM, ADR-0027). */
function barraVertical(valor: number, maximo: number, etiqueta: string, texto: string): HTMLElement {
  const barra = h('span', { class: valor === 0 ? 'mz-grafica__barra mz-grafica__barra--vacia' : 'mz-grafica__barra', 'aria-hidden': 'true' });
  barra.style.height = `${String(maximo === 0 ? 0 : Math.round((100 * valor) / maximo))}%`;
  return h('li', { class: 'mz-grafica__columna' }, h('span', { class: 'mz-grafica__pista', 'aria-hidden': 'true' }, barra), h('span', { class: 'mz-grafica__etiqueta', 'aria-hidden': 'true' }, etiqueta), soloLector(texto));
}

/** Penpot «Avances · sin datos» (HU-09): la primera sesión es lo que llena esta pantalla. */
export function avancesVacioView(p: { onEmpezar: () => void }): HTMLElement {
  return h(
    'section',
    { class: 'mz-pantalla mz-avances', 'aria-labelledby': 'titulo-avances' },
    h('h1', { id: 'titulo-avances', class: 'mz-t-titulo-de-panel' }, es.avances.titulo),
    h(
      'div',
      { class: 'mz-al-dia' },
      h('span', { class: 'mz-al-dia__marca' }, icono('chart')),
      h('h2', { class: 'mz-al-dia__titulo' }, es.avances.sinDatosTitulo),
      h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.avances.sinDatosTexto),
      boton({ texto: es.avances.empezar, variante: 'primario', onClick: p.onEmpezar }),
    ),
  );
}

/**
 * Penpot «Avances» (HU-09, RF-11, §3.5; ADR-0031): aprendidos por nivel, racha con los 30 días de
 * actividad, previsión de repasos y aciertos por semana. Cada gráfica se lee como texto.
 */
export function avancesView(d: AvancesDatos): HTMLElement {
  const niveles = tarjeta(
    { rotulo: es.avances.porNivel, region: true },
    h(
      'ul',
      { class: 'mz-niveles' },
      ...d.niveles.map((n) => {
        const nombre = format(es.avances.nivel, { n: n.level });
        return h(
          'li',
          { class: 'mz-nivel' },
          h('span', { class: 'mz-nivel__nombre' }, nombre),
          barraProgreso({ actual: n.aprendidas, total: n.total, etiqueta: nombre }),
          h('span', { class: 'mz-nivel__cifra' }, format(es.avances.deTotal, { n: n.aprendidas, total: n.total })),
          h('span', { class: 'mz-nivel__detalle' }, format(es.avances.detalleNivel, { repasar: n.porRepasar, nuevas: n.nuevas })),
        );
      }),
    ),
  );

  const celdas = d.actividad.map((a, i) => {
    const celda = h('li', { class: a.repasos > 0 ? 'mz-dia mz-dia--hecho' : 'mz-dia' }, soloLector(format(es.avances.dia, { fecha: diaCorto.format(fechaDeClave(a.dia)), repasos: plural(a.repasos, es.avances.repasos) })));
    if (i === 0) {
      // La cuadrícula va de lunes a domingo: el primer día empieza en su columna.
      celda.style.gridColumnStart = String(columnaDia(a.dia));
    }
    return celda;
  });
  const racha = tarjeta(
    { rotulo: es.avances.racha, region: true },
    h('p', { class: 'mz-racha' }, icono('flame'), h('span', { class: 'mz-racha__valor' }, plural(d.racha, es.avances.dias)), ' ', h('span', { class: 'mz-racha__texto' }, es.avances.deRacha)),
    h('p', { class: 'mz-solo-lector' }, es.avances.actividad),
    h('ol', { class: 'mz-actividad' }, ...celdas),
  );

  const maxPrevision = Math.max(0, ...d.prevision.map((x) => x.repasos));
  const prevision = tarjeta(
    { rotulo: es.avances.prevision, region: true },
    h(
      'ol',
      { class: 'mz-grafica' },
      ...d.prevision.map((x) => {
        const fecha = fechaDeClave(x.dia);
        return barraVertical(x.repasos, maxPrevision, inicialDia.format(fecha).toUpperCase(), format(es.avances.dia, { fecha: diaCorto.format(fecha), repasos: plural(x.repasos, es.avances.repasos) }));
      }),
    ),
  );

  const aciertos = tarjeta(
    { rotulo: es.avances.aciertos, region: true },
    h(
      'ol',
      { class: 'mz-grafica' },
      ...d.aciertos.map((w, i) =>
        // ADR-0031: la barra es el porcentaje de aciertos; una semana sin repasos queda vacía.
        barraVertical(w.aciertos, w.repasos, format(es.avances.semana, { n: i + 1 }), format(es.avances.semanaDetalle, {
          desde: diaCorto.format(fechaDeClave(w.desde)),
          hasta: diaCorto.format(fechaDeClave(w.hasta)),
          aciertos: plural(w.aciertos, es.avances.aciertosDe),
          repasos: plural(w.repasos, es.avances.repasos),
        })),
      ),
    ),
  );

  return h(
    'section',
    { class: 'mz-pantalla mz-avances', 'aria-labelledby': 'titulo-avances' },
    h('h1', { id: 'titulo-avances', class: 'mz-t-titulo-de-panel' }, es.avances.titulo),
    h('div', { class: 'mz-avances__tarjetas' }, niveles, racha, prevision, aciertos),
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
  modo: string;
  tamano: string;
  onCambio: (campo: 'ritmo' | 'tema' | 'modo' | 'tamano', valor: string) => void;
}): HTMLElement {
  const opciones = (campo: 'ritmo' | 'tema' | 'modo' | 'tamano', actual: string, lista: readonly [string, string][]): HTMLElement =>
    h(
      'fieldset',
      {},
      h('legend', {}, { ritmo: es.ajustes.ritmo, tema: es.ajustes.tema, modo: es.ajustes.modo, tamano: es.ajustes.tamano }[campo]),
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
    opciones('tema', p.tema, [['calma', es.ajustes.calma], ['pop', es.ajustes.pop], ['te', es.ajustes.te]]),
    opciones('modo', p.modo, [['claro', es.ajustes.claro], ['oscuro', es.ajustes.oscuro], ['sistema', es.ajustes.sistema]]),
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
