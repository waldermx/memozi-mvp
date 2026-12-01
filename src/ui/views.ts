import { es } from '../i18n/es';
import { format, plural } from '../i18n/format';
import { aviso, barraProgreso, barraTitulo, boton, casilla, fila, grupoOpciones, icono, indicadorPasos, interruptor, tarjeta, type EstadoPalabra, type Opcion } from './componentes';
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
  /** Tabla 7: tras 14 días sin respaldo, el aviso de Inicio es una entrada al respaldo; null sin aviso. */
  respaldo: { readonly onExportar: () => void } | null;
}): HTMLElement {
  const alDia = p.pendientes + p.nuevas === 0;
  const respaldo =
    p.respaldo === null
      ? null
      : h('div', { class: 'mz-inicio__respaldo' }, aviso(es.respaldo.aviso), boton({ texto: es.respaldo.exportar, variante: 'secundario', onClick: p.respaldo.onExportar }));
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
    respaldo,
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
    // Evaluación heurística A-02: las iniciales de los días sobre la cuadrícula (lunes a domingo).
    h('div', { class: 'mz-semana', 'aria-hidden': 'true' }, ...Array.from({ length: 7 }, (_, i) => h('span', {}, inicialDia.format(new Date(Date.UTC(2026, 10, 30 + i, 12))).toUpperCase()))),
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

/**
 * Penpot «Cuenta» (Figura 1: los ajustes y el respaldo están dentro de la cuenta). HU-08: sin nombre ni
 * datos personales; la versión gratuita no tiene cuenta. El respaldo (RF-14) está en la propia pantalla.
 */
/** Pedido n.º 34: en la PWA, un campo de archivo; en el APK, un botón que abre el selector de Android. */
export type OrigenImportar = { readonly tipo: 'archivo'; readonly onArchivo: (archivo: File) => void } | { readonly tipo: 'selector'; readonly onPulsar: () => void };

function botonImportar(texto: string, importar: OrigenImportar): HTMLElement {
  if (importar.tipo === 'selector') {
    return boton({ texto, variante: 'secundario', onClick: importar.onPulsar });
  }
  const archivo = h('input', {
    type: 'file',
    accept: 'application/json,.json',
    class: 'mz-boton-archivo__entrada',
    onchange: (ev: Event) => {
      const f = (ev.target as HTMLInputElement).files?.[0];
      if (f !== undefined) {
        importar.onArchivo(f);
      }
    },
  });
  return h('label', { class: 'mz-boton mz-boton--secundario mz-boton-archivo' }, texto, archivo);
}

export function cuentaView(p: {
  avisoRespaldo: boolean;
  onExportar: () => void;
  importar: OrigenImportar;
  onAjustes: () => void;
  onAcerca: () => void;
}): HTMLElement {
  return h(
    'section',
    { class: 'mz-pantalla mz-cuenta', 'aria-labelledby': 'titulo-cuenta' },
    h('h1', { id: 'titulo-cuenta', class: 'mz-t-titulo-de-panel' }, es.cuenta.titulo),
    tarjeta(
      { acento: true },
      h(
        'div',
        { class: 'mz-perfil' },
        h('span', { class: 'mz-perfil__avatar' }, icono('user')),
        h('div', {}, h('p', { class: 'mz-perfil__nombre' }, es.cuenta.perfil), h('p', { class: 'mz-perfil__detalle' }, es.cuenta.perfilDetalle)),
      ),
    ),
    tarjeta(
      { rotulo: es.cuenta.respaldo, region: true },
      h('p', { class: 'mz-t-cuerpo' }, es.cuenta.respaldoTexto),
      // Penpot «Aviso y banner»: el recordatorio de respaldo es permanente, no un mensaje (ADR-0022).
      p.avisoRespaldo ? aviso(es.respaldo.aviso) : null,
      h(
        'div',
        { class: 'mz-acciones' },
        boton({ texto: es.cuenta.exportar, variante: 'secundario', onClick: p.onExportar }),
        botonImportar(es.cuenta.importar, p.importar),
      ),
    ),
    tarjeta(
      { rotulo: es.cuenta.plan },
      h('p', { class: 'mz-plan' }, h('span', { class: 'mz-plan__nombre' }, es.cuenta.gratis), h('span', { class: 'mz-plan__proximo' }, es.cuenta.pro)),
    ),
    fila({ icono: 'set', titulo: es.cuenta.ajustes, detalle: es.cuenta.ajustesDetalle, onClick: p.onAjustes }),
    fila({ icono: 'dict', titulo: es.cuenta.acerca, detalle: es.cuenta.acercaDetalle, onClick: p.onAcerca }),
  );
}

export interface AjustesValores {
  readonly theme: string;
  readonly mode: string;
  readonly textSize: string;
  readonly newWordsLevel: number;
  readonly pace: string;
  readonly audio: boolean;
  readonly reduceMotion: boolean;
}

type CampoAjuste = keyof AjustesValores;

function puntos(n: number): HTMLElement {
  return h('span', { class: 'mz-ritmo', 'aria-hidden': 'true' }, ...Array.from({ length: n }, () => h('span', { class: 'mz-ritmo__punto' })));
}

/**
 * Penpot «Ajustes» (HU-11, RF-13, Tabla 7; ADR-0028): apariencia (tema, modo y tamaño del texto),
 * nivel de las nuevas, ritmo, audio (con grabación o voz) y reducir movimiento. Cada cambio se guarda al
 * instante; restablecer pide confirmación. Sin el «nivel de ayuda» de Penpot (revisión del ADR-0028).
 */
export function ajustesView(p: {
  valores: AjustesValores;
  /** Penpot pone el ritmo en «caracteres nuevos al día»: 5, 10 y 15 (ADR-0028). */
  porDia: Readonly<Record<string, number>>;
  audioDisponible: boolean;
  /** ADR-0037, regla 7: HSK 1 a 3 y los niveles de HSK 4 a 6 que estén disponibles. */
  nivelesElegibles: readonly number[];
  /** ADR-0037: tarjeta «Más niveles» (src/ui/niveles.ts); null si no hay niveles descargables. */
  masNiveles: HTMLElement | null;
  onCambio: (campo: CampoAjuste, valor: string | number | boolean) => void;
  onRestablecer: () => void;
  onVolver: () => void;
}): HTMLElement {
  const v = p.valores;
  const grupo = (campo: CampoAjuste, leyenda: string, forma: 'tarjeta' | 'pildora', opciones: readonly Opcion[], oculta = false): HTMLElement =>
    grupoOpciones({
      leyenda,
      leyendaOculta: oculta,
      forma,
      opciones,
      elegida: String(v[campo]),
      onCambio: (valor) => { p.onCambio(campo, campo === 'newWordsLevel' ? Number(valor) : valor); },
    });
  const muestra = (id: string): HTMLElement =>
    h('span', { class: `mz-muestra mz-muestra--${id}`, 'aria-hidden': 'true' }, h('span', {}), h('span', {}), h('span', {}));
  return h(
    'section',
    { class: 'mz-pantalla mz-ajustes', 'aria-labelledby': 'titulo-ajustes' },
    barraTitulo({ titulo: es.ajustes.titulo, etiquetaVolver: es.ajustes.volver, onVolver: p.onVolver }),
    h(
      'div',
      { class: 'mz-ajustes__cuerpo' },
      tarjeta(
        { rotulo: es.ajustes.apariencia },
        grupo('theme', es.ajustes.tema, 'tarjeta', [
          { valor: 'calma', texto: es.ajustes.calma, visual: muestra('calma') },
          { valor: 'pop', texto: es.ajustes.pop, visual: muestra('pop') },
          { valor: 'te', texto: es.ajustes.te, visual: muestra('te') },
        ], true),
        grupo('mode', es.ajustes.modo, 'pildora', [
          { valor: 'claro', texto: es.ajustes.claro },
          { valor: 'oscuro', texto: es.ajustes.oscuro },
          { valor: 'sistema', texto: es.ajustes.sistema },
        ], true),
        grupo('textSize', es.ajustes.tamano, 'pildora', [
          { valor: 'normal', texto: es.ajustes.normal },
          { valor: 'grande', texto: es.ajustes.grande },
          { valor: 'muy-grande', texto: es.ajustes.muyGrande },
        ]),
      ),
      tarjeta(
        { rotulo: es.ajustes.nivel },
        grupo('newWordsLevel', es.ajustes.nivel, 'tarjeta', p.nivelesElegibles.map((n) => ({
          valor: String(n),
          texto: format(es.ajustes.nivelHsk, { n }),
          visual: h('span', { class: 'mz-numeral', 'aria-hidden': 'true' }, String(n)),
        })), true),
      ),
      p.masNiveles,
      tarjeta(
        { rotulo: es.ajustes.ritmo },
        grupo('pace', es.ajustes.ritmo, 'tarjeta', [
          { valor: 'relajado', texto: es.ajustes.relajado, detalle: format(es.ajustes.alDia, { n: p.porDia['relajado'] ?? 0 }), visual: puntos(3) },
          { valor: 'estandar', texto: es.ajustes.sugerido, detalle: format(es.ajustes.alDia, { n: p.porDia['estandar'] ?? 0 }), visual: puntos(5) },
          { valor: 'intensivo', texto: es.ajustes.intensivo, detalle: format(es.ajustes.alDia, { n: p.porDia['intensivo'] ?? 0 }), visual: puntos(8) },
        ], true),
      ),
      // HU-18, ADR-0029 y ADR-0036: el interruptor existe si hay grabaciones o una voz local en chino.
      p.audioDisponible ? tarjeta({}, interruptor({ texto: es.ajustes.audio, activo: v.audio, onCambio: (a) => { p.onCambio('audio', a); } })) : null,
      tarjeta({}, interruptor({ texto: es.ajustes.reducirMovimiento, activo: v.reduceMotion, onCambio: (a) => { p.onCambio('reduceMotion', a); } })),
      boton({ texto: es.ajustes.restablecer, variante: 'secundario', onClick: p.onRestablecer }),
    ),
  );
}

/** «Acerca de y licencias» (Penpot «Cuenta»; RNF-09): la licencia del código y la atribución de los datos. */
export function acercaView(p: { onVolver: () => void }): HTMLElement {
  return h(
    'section',
    { class: 'mz-pantalla mz-acerca', 'aria-labelledby': 'titulo-acerca' },
    barraTitulo({ titulo: es.acerca.titulo, etiquetaVolver: es.acerca.volver, onVolver: p.onVolver }),
    h(
      'div',
      { class: 'mz-ajustes__cuerpo' },
      h('p', { class: 'mz-t-cuerpo' }, es.acerca.texto),
      tarjeta({ rotulo: es.acerca.codigo }, h('p', { class: 'mz-licencia' }, es.acerca.codigoLicencia)),
      tarjeta(
        { rotulo: es.acerca.datos },
        h(
          'dl',
          { class: 'mz-licencias' },
          ...es.acerca.fuentes.flatMap((f) => [h('dt', {}, f.nombre), h('dd', { class: 'mz-licencia' }, f.licencia)]),
        ),
      ),
    ),
  );
}

export interface EleccionInicial {
  readonly newWordsLevel: number;
  readonly pace: string;
  readonly theme: string;
  readonly mode: string;
}

/**
 * Penpot «Bienvenida 1 a 3» (HU-08, RF-10, Figura 2; ADR-0028): qué hace MemoZi, nivel y meta, y tema.
 * Son tres pantallas antes de la práctica guiada; «Saltar» en cualquiera aplica lo elegido y los
 * predeterminados. Ninguna pide datos personales.
 */
export function bienvenidaView(p: {
  paso: 1 | 2 | 3;
  eleccion: EleccionInicial;
  /** ADR-0028: palabras nuevas por día de cada ritmo (5, 10 y 15). */
  porDia: Readonly<Record<string, number>>;
  onElegir: (campo: keyof EleccionInicial, valor: string | number) => void;
  onSiguiente: () => void;
  onAtras: () => void;
  onSaltar: () => void;
  importar: OrigenImportar;
}): { view: HTMLElement; modelo: HTMLElement | null } {
  const grupo = (campo: keyof EleccionInicial, leyenda: string, forma: 'tarjeta' | 'pildora', opciones: readonly Opcion[]): HTMLElement =>
    grupoOpciones({ leyenda, forma, opciones, elegida: String(p.eleccion[campo]), onCambio: (valor) => { p.onElegir(campo, campo === 'newWordsLevel' ? Number(valor) : valor); } });
  const numeral = (n: number): HTMLElement => h('span', { class: 'mz-numeral', 'aria-hidden': 'true' }, String(n));
  const muestra = (id: string): HTMLElement => h('span', { class: `mz-muestra mz-muestra--${id}`, 'aria-hidden': 'true' }, h('span', {}), h('span', {}), h('span', {}));
  let modelo: HTMLElement | null = null;
  let cuerpo: (HTMLElement | null)[];
  if (p.paso === 1) {
    modelo = h('div', { class: 'mz-lienzo mz-lienzo--modelo mz-bienvenida__modelo', 'aria-hidden': 'true' });
    cuerpo = [
      modelo,
      h('h1', { class: 'mz-bienvenida__titulo' }, es.bienvenida.titulo),
      h('p', { class: 'mz-t-cuerpo mz-bienvenida__texto' }, es.bienvenida.texto),
      h('p', { class: 'mz-t-cuerpo mz-bienvenida__texto' }, es.bienvenida.sinConexion),
      // I-2 del autor: quien ya tiene un respaldo lo importa aquí y se salta el resto.
      h('p', { class: 'mz-bienvenida__ya' }, es.bienvenida.yaUsas),
      botonImportar(es.bienvenida.importar, p.importar),
    ];
  } else if (p.paso === 2) {
    cuerpo = [
      h('h1', {}, es.bienvenida.nivelTitulo),
      grupo('newWordsLevel', es.bienvenida.nivel, 'tarjeta', [1, 2, 3].map((n) => ({ valor: String(n), texto: format(es.ajustes.nivelHsk, { n }), visual: numeral(n) }))),
      grupo('pace', es.bienvenida.meta, 'tarjeta', (['relajado', 'estandar', 'intensivo'] as const).map((ritmo) => {
        const n = p.porDia[ritmo] ?? 0;
        return { valor: ritmo, texto: ritmo === 'estandar' ? format(es.bienvenida.sugerido, { n }) : String(n), visual: numeral(n) };
      })),
    ];
  } else {
    cuerpo = [
      h('h1', {}, es.bienvenida.temaTitulo),
      grupo('theme', es.bienvenida.tema, 'tarjeta', [
        { valor: 'calma', texto: es.ajustes.calma, visual: muestra('calma') },
        { valor: 'pop', texto: es.ajustes.pop, visual: muestra('pop') },
        { valor: 'te', texto: es.ajustes.te, visual: muestra('te') },
      ]),
      grupo('mode', es.bienvenida.modo, 'pildora', [
        { valor: 'claro', texto: es.ajustes.claro },
        { valor: 'oscuro', texto: es.ajustes.oscuro },
        { valor: 'sistema', texto: es.ajustes.sistema },
      ]),
    ];
  }
  const view = h(
    'section',
    { class: 'mz-pantalla mz-bienvenida' },
    h('div', { class: 'mz-bienvenida__arriba' }, h('button', { type: 'button', class: 'mz-saltar', onclick: p.onSaltar }, es.bienvenida.saltar)),
    h('div', { class: 'mz-bienvenida__cuerpo' }, ...cuerpo),
    h(
      'div',
      { class: 'mz-bienvenida__pie' },
      indicadorPasos({ total: 3, actual: p.paso, etiqueta: format(es.bienvenida.paso, { n: p.paso }) }),
      h(
        'div',
        { class: 'mz-bienvenida__botones' },
        p.paso === 1 ? null : boton({ texto: es.bienvenida.atras, variante: 'secundario', onClick: p.onAtras }),
        boton({ texto: p.paso === 3 ? es.bienvenida.empezar : es.bienvenida.siguiente, variante: 'primario', onClick: p.onSiguiente }),
      ),
    ),
  );
  return { view, modelo };
}

/**
 * Figura 2: al final del primer uso se sugiere instalar la PWA y se pide almacenamiento persistente.
 * Wargo (2020, cap. 2): el botón propio solo aparece si el navegador ofreció instalar
 * (`beforeinstallprompt`); si no, se explica cómo hacerlo desde su menú.
 */
export function instalacionView(p: { puedeInstalar: boolean; persistente: boolean | null; onInstalar: () => void; onInicio: () => void }): HTMLElement {
  return h(
    'section',
    { class: 'mz-pantalla mz-bienvenida', 'aria-labelledby': 'titulo-instalar' },
    h(
      'div',
      { class: 'mz-bienvenida__cuerpo mz-al-dia' },
      h('span', { class: 'mz-al-dia__marca' }, icono('down')),
      h('h1', { id: 'titulo-instalar', class: 'mz-al-dia__titulo' }, es.bienvenida.instalarTitulo),
      h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.bienvenida.instalarTexto),
      p.puedeInstalar ? null : h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.bienvenida.instalarMenu),
      p.persistente === null ? null : h('p', { class: 'mz-t-cuerpo mz-ayuda' }, p.persistente ? es.bienvenida.persistente : es.bienvenida.noPersistente),
    ),
    h(
      'div',
      { class: 'mz-bienvenida__botones' },
      p.puedeInstalar ? boton({ texto: es.bienvenida.instalar, variante: 'secundario', onClick: p.onInstalar }) : null,
      boton({ texto: es.bienvenida.irInicio, variante: 'primario', onClick: p.onInicio }),
    ),
  );
}
