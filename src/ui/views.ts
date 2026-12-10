import { es } from '../i18n/es';
import { format, plural } from '../i18n/format';
import type { DailyReviews, HeatDay, StudyTotals } from '../domain/progress-stats';
import { aviso, barraProgreso, barraTitulo, boton, fila, grupoCasillas, grupoOpciones, icono, indicadorPasos, interruptor, tarjeta, type Opcion } from './componentes';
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
 * «Aprender caracteres nuevos» (ADR-0026). Debajo, los dos mapas de actividad (HU-09, ADR-0031).
 */
export function homeView(p: {
  pendientes: number;
  nuevas: number;
  /** «mañana a las 08:30», o null si no hay nada programado. */
  siguiente: string | null;
  puedeAprenderMas: boolean;
  /** Penpot «Inicio» (HU-09, ADR-0031): null si no hubo repasos en las últimas semanas. */
  racha: { readonly dias: number; readonly mapa: readonly (readonly HeatDay[])[] } | null;
  onEmpezar: () => void;
  onAprenderMas: () => void;
  /** ADR-0042: sin nuevas disponibles, Inicio lleva al diccionario. */
  onDiccionario: () => void;
  /** Tabla 7: tras 14 días sin respaldo, el aviso de Inicio es una entrada al respaldo; null sin aviso. */
  respaldo: { readonly onExportar: () => void } | null;
  /** H-25: todavía no hay ningún repaso. */
  primeraVez?: boolean;
}): HTMLElement {
  const alDia = p.pendientes + p.nuevas === 0;
  const respaldo =
    p.respaldo === null
      ? null
      : h('div', { class: 'mz-inicio__respaldo' }, aviso(es.respaldo.aviso), boton({ texto: es.respaldo.exportar, variante: 'secundario', onClick: p.respaldo.onExportar }));
  const racha =
    p.racha === null
      ? null
      : h(
          'div',
          { class: 'mz-inicio__rachas' },
          tarjeta({ rotulo: es.inicio.semana, region: true }, mapaSemanal(p.racha.mapa)),
          tarjeta({ rotulo: es.inicio.racha, region: true }, mapaCalor(p.racha.mapa, p.racha.dias)),
        );
  const cuerpo = alDia
    ? h(
        'div',
        { class: 'mz-al-dia' },
        h('span', { class: 'mz-al-dia__marca' }, icono('check')),
        h('h2', { class: 'mz-al-dia__titulo' }, es.inicio.todoAlDia),
        h('p', { class: 'mz-t-cuerpo mz-ayuda' }, p.siguiente === null ? es.inicio.sinPendientes : format(es.inicio.siguiente, { cuando: p.siguiente })),
        p.puedeAprenderMas
          ? boton({ texto: es.inicio.aprenderNuevas, variante: 'secundario', onClick: p.onAprenderMas })
          : h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.inicio.sinNuevas),
        p.puedeAprenderMas ? null : boton({ texto: es.inicio.abrirDiccionario, variante: 'secundario', onClick: p.onDiccionario }),
        racha,
      )
    : h(
        'div',
        { class: 'mz-inicio__cuerpo' },
        tarjeta(
          { rotulo: es.inicio.hoy, acento: true },
          h('div', { class: 'mz-cifras' }, cifra(p.pendientes, es.inicio.repasos), cifra(p.nuevas, es.inicio.nuevas)),
        ),
        racha,
        // Revisión del autor (ADR-0025): sin nota ni enlace al diccionario; está en la barra inferior y
        // su regla la explica el diálogo de confirmación.
      );
  return h(
    'section',
    { class: 'mz-pantalla mz-inicio', 'aria-labelledby': 'titulo-inicio' },
    h('h1', { id: 'titulo-inicio', class: 'mz-t-titulo-de-panel' }, p.primeraVez === true ? es.inicio.tituloPrimeraVez : es.inicio.titulo),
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
  readonly hoy: DailyReviews;
  readonly totales: StudyTotals;
  readonly actividad: readonly DailyReviews[];
  readonly prevision: readonly { readonly dia: string; readonly repasos: number }[];
}

/** Las claves AAAA-MM-DD son días locales: se formatean en UTC para no correrlas de día. */
const fechaDeClave = (dia: string): Date => new Date(`${dia}T12:00:00Z`);
const diaCorto = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const inicialDia = new Intl.DateTimeFormat('es-MX', { weekday: 'narrow', timeZone: 'UTC' });
const diaSemanaCorto = new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' });

/** «Lun», «Mié»: la abreviatura sin punto y con mayúscula inicial. */
function nombreDelDia(indice: number): string {
  const nombre = diaSemanaCorto.format(new Date(Date.UTC(2026, 10, 30 + indice, 12))).replace(/\.$/u, '');
  return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`;
}

/** Cinco tonos, como GitHub: sin repasos, 1–4, 5–9, 10–19 y 20 o más. */
function nivelDeCalor(repasos: number): number {
  if (repasos === 0) {
    return 0;
  }
  if (repasos < 5) {
    return 1;
  }
  if (repasos < 10) {
    return 2;
  }
  return repasos < 20 ? 3 : 4;
}

/** Una celda del mapa, con su tono y su descripción; las futuras quedan vacías. */
function celdaDeMapa(celda: HeatDay): HTMLElement {
  if (celda.futuro) {
    return h('span', { class: 'mz-mapa__celda mz-mapa__celda--futuro', 'aria-hidden': 'true' });
  }
  return h('span', {
    class: 'mz-mapa__celda',
    'data-nivel': String(nivelDeCalor(celda.repasos)),
    title: format(es.avances.dia, { fecha: diaCorto.format(fechaDeClave(celda.dia)), repasos: plural(celda.repasos, es.avances.repasos) }),
  });
}

/** Pedido del autor: la semana en curso de lunes a viernes, con las iniciales que usa Avances. */
function mapaSemanal(mapa: readonly (readonly HeatDay[])[]): HTMLElement {
  const dias = (mapa[mapa.length - 1] ?? []).slice(0, 5);
  const conRepasos = dias.filter((d) => !d.futuro && d.repasos > 0).length;
  const rejilla = h('div', {
    class: 'mz-mapa mz-mapa--semana',
    role: 'img',
    'aria-label': format(es.inicio.semanaResumen, { n: conRepasos }),
  });
  rejilla.style.gridTemplateColumns = 'repeat(5, minmax(0, 1fr))';
  for (const celda of dias) {
    rejilla.append(h('span', { class: 'mz-mapa__dia', 'aria-hidden': 'true' }, inicialDia.format(fechaDeClave(celda.dia)).toUpperCase()));
  }
  for (const celda of dias) {
    rejilla.append(celdaDeMapa(celda));
  }
  return rejilla;
}

/**
 * Pedido del autor: en Inicio, la racha es un mapa de calor tipo GitHub/Anki. Una columna por semana
 * y una fila por día, de lunes a domingo; la intensidad sale de los repasos del día local (ADR-0031).
 */
function mapaCalor(mapa: readonly (readonly HeatDay[])[], racha: number): HTMLElement {
  const conRepasos = mapa.flat().filter((d) => !d.futuro && d.repasos > 0).length;
  const rejilla = h('div', {
    class: 'mz-mapa',
    role: 'img',
    'aria-label': format(es.inicio.rachaResumen, {
      racha: plural(racha, es.avances.dias),
      dias: plural(conRepasos, es.inicio.conRepasos),
      semanas: mapa.length,
    }),
  });
  rejilla.style.gridTemplateColumns = `auto repeat(${String(mapa.length)}, minmax(18px, 1fr))`;
  for (let dia = 0; dia < 7; dia++) {
    rejilla.append(h('span', { class: 'mz-mapa__dia', 'aria-hidden': 'true' }, nombreDelDia(dia)));
    for (const semana of mapa) {
      const celda = semana[dia];
      rejilla.append(celda === undefined ? h('span', { class: 'mz-mapa__celda mz-mapa__celda--futuro', 'aria-hidden': 'true' }) : celdaDeMapa(celda));
    }
  }
  const leyenda = h(
    'div',
    { class: 'mz-mapa__leyenda', 'aria-hidden': 'true' },
    h('span', {}, es.inicio.menos),
    ...[0, 1, 2, 3, 4].map((nivel) => h('span', { class: 'mz-mapa__muestra', 'data-nivel': String(nivel) })),
    h('span', {}, es.inicio.mas),
  );
  return h('div', { class: 'mz-mapa__marco' }, rejilla, leyenda);
}

/** Texto que solo leen los lectores de pantalla (RNF-04: la gráfica no depende de la forma). */
function soloLector(texto: string): HTMLElement {
  return h('span', { class: 'mz-solo-lector' }, texto);
}

/** «12 min», «1 h 20 min»: el tiempo de estudio, como lo cuenta Anki. */
function duracion(ms: number): string {
  const minutos = ms <= 0 ? 0 : Math.max(1, Math.round(ms / 60_000));
  if (minutos < 60) {
    return `${String(minutos)} min`;
  }
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${String(horas)} h` : `${String(horas)} h ${String(resto)} min`;
}

function porcentaje(parte: number, total: number): number {
  return total === 0 ? 0 : Math.round((100 * parte) / total);
}

/** Una cifra cuyo valor ya viene formado («82 %», «1 h 20 min»), con su etiqueta debajo. */
function cifraTexto(valor: string, texto: string): HTMLElement {
  return h('p', { class: 'mz-cifra' }, h('span', { class: 'mz-cifra__valor' }, valor), ' ', h('span', { class: 'mz-cifra__texto' }, texto));
}

/** Etiqueta de las gráficas de 30 columnas: el día del mes cada cinco, para no amontonar. */
function etiquetaDia(dia: string, indice: number, total: number): string {
  return indice % 5 === 0 || indice === total - 1 ? String(Number(dia.slice(8, 10))) : '';
}

/** Barra de una gráfica de columnas: la altura es la proporción del máximo (CSSOM, ADR-0027). */
function columnaDeBarra(p: { valor: number; maximo: number; etiqueta: string; texto: string; parte?: number }): HTMLElement {
  const barra = h('span', { class: 'mz-barras__barra', 'aria-hidden': 'true' });
  if (p.valor === 0) {
    barra.classList.add('mz-barras__barra--vacia');
  } else {
    barra.style.height = `${String(porcentaje(p.valor, p.maximo))}%`;
  }
  if (p.parte === undefined) {
    barra.classList.add('mz-barras__barra--llena');
  } else {
    const bien = h('span', { class: 'mz-barras__parte mz-barras__parte--bien', 'aria-hidden': 'true' });
    bien.style.height = `${String(porcentaje(p.parte, p.valor))}%`;
    const resto = h('span', { class: 'mz-barras__parte mz-barras__parte--resto', 'aria-hidden': 'true' });
    resto.style.height = `${String(p.valor === 0 ? 0 : 100 - porcentaje(p.parte, p.valor))}%`;
    barra.append(bien, resto);
  }
  return h(
    'li',
    { class: 'mz-barras__columna', title: p.texto },
    h('span', { class: 'mz-barras__pista', 'aria-hidden': 'true' }, barra),
    h('span', { class: 'mz-barras__etiqueta', 'aria-hidden': 'true' }, p.etiqueta),
    soloLector(p.texto),
  );
}

/** «Repasos» de Anki: una columna por día, partida entre los repasos con y sin «otra vez». */
function graficaRepasos(dias: readonly DailyReviews[]): HTMLElement {
  const maximo = Math.max(1, ...dias.map((d) => d.repasos));
  return h(
    'ol',
    { class: 'mz-barras' },
    ...dias.map((d, i) =>
      columnaDeBarra({
        valor: d.repasos,
        maximo,
        parte: d.retenidos,
        etiqueta: etiquetaDia(d.dia, i, dias.length),
        texto: format(es.avances.dia, { fecha: diaCorto.format(fechaDeClave(d.dia)), repasos: plural(d.repasos, es.avances.repasos) }),
      }),
    ),
  );
}

/** «Future due» de Anki: las tarjetas que vencen cada día de los próximos treinta. */
function graficaPrevision(dias: readonly { readonly dia: string; readonly repasos: number }[]): HTMLElement {
  const maximo = Math.max(1, ...dias.map((d) => d.repasos));
  return h(
    'ol',
    { class: 'mz-barras' },
    ...dias.map((d, i) =>
      columnaDeBarra({
        valor: d.repasos,
        maximo,
        etiqueta: etiquetaDia(d.dia, i, dias.length),
        texto: format(es.avances.dia, { fecha: diaCorto.format(fechaDeClave(d.dia)), repasos: plural(d.repasos, es.avances.repasos) }),
      }),
    ),
  );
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
 * Penpot «Avances» (HU-09, RF-11, §3.5; ADR-0031) con la mirada de las estadísticas de Anki
 * con las estadísticas esenciales: hoy, colección, actividad, previsión y niveles.
 * Cada gráfica se lee como texto.
 */
export function avancesView(d: AvancesDatos): HTMLElement {
  const totalPalabras = d.niveles.reduce((sum, n) => sum + n.total, 0);
  const aprendidas = d.niveles.reduce((sum, n) => sum + n.aprendidas, 0);
  const pctRetencion = porcentaje(d.totales.retenidos, d.totales.repasos);
  const ancho = (el: HTMLElement): HTMLElement => {
    el.classList.add('mz-avances__ancho');
    return el;
  };

  const hoy = tarjeta(
    { rotulo: es.avances.hoy, region: true },
    h(
      'div',
      { class: 'mz-cifras mz-cifras--dos' },
      cifra(d.hoy.repasos, es.avances.repasos),
      cifra(d.hoy.retenidos, es.avances.sinOtraVezCifra),
    ),
  );

  const coleccion = tarjeta(
    { rotulo: es.avances.coleccion, region: true },
    h(
      'div',
      { class: 'mz-cifras mz-cifras--tres' },
      cifra(aprendidas, es.avances.aprendidas),
      cifraTexto(d.totales.repasos === 0 ? '—' : `${String(pctRetencion)} %`, es.avances.retencionDe),
      cifraTexto(duracion(d.totales.ms), es.avances.tiempo),
    ),
    h('p', { class: 'mz-avances__nota' }, format(es.avances.deTotal, { n: aprendidas, total: totalPalabras })),
    h('p', { class: 'mz-avances__nota' }, es.avances.retencionExplicacion),
  );

  const repasosDelDia = d.actividad.reduce((sum, dia) => sum + dia.repasos, 0);
  const diasActivos = d.actividad.filter((dia) => dia.repasos > 0).length;
  const actividad = ancho(
    tarjeta(
      { rotulo: es.avances.actividad, region: true },
      graficaRepasos(d.actividad),
      h(
        'p',
        { class: 'mz-leyenda', 'aria-hidden': 'true' },
        h('span', { class: 'mz-leyenda__marca mz-leyenda__marca--bien' }),
        es.avances.sinOtraVez,
        h('span', { class: 'mz-leyenda__marca mz-leyenda__marca--resto' }),
        es.avances.conOtraVez,
      ),
      h('p', { class: 'mz-avances__nota' }, format(es.avances.actividadResumen, { repasos: plural(repasosDelDia, es.avances.repasos), dias: plural(diasActivos, es.avances.dias) })),
    ),
  );

  const prevision = ancho(tarjeta({ rotulo: es.avances.prevision, region: true }, graficaPrevision(d.prevision)));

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

  return h(
    'section',
    { class: 'mz-pantalla mz-avances', 'aria-labelledby': 'titulo-avances' },
    h('h1', { id: 'titulo-avances', class: 'mz-t-titulo-de-panel' }, es.avances.titulo),
    h('div', { class: 'mz-avances__tarjetas' }, hoy, coleccion, actividad, prevision, niveles),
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
    fila({ icono: 'set', titulo: es.cuenta.ajustes, detalle: es.cuenta.ajustesDetalle, onClick: p.onAjustes }),
    fila({ icono: 'dict', titulo: es.cuenta.acerca, detalle: es.cuenta.acercaDetalle, onClick: p.onAcerca }),
  );
}

export interface AjustesValores {
  readonly theme: string;
  readonly mode: string;
  readonly textSize: string;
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
      onCambio: (valor) => { p.onCambio(campo, valor); },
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
      // ADR-0054: el logotipo (mapa de bits, 256 y 512 px) y la explicación de cómo se lee.
      h(
        'figure',
        { class: 'mz-acerca__logo' },
        h('img', {
          src: '/logo-256.webp',
          srcset: '/logo-256.webp 256w, /logo-512.webp 512w',
          sizes: '160px',
          width: '160',
          height: '160',
          alt: es.acerca.logoAlt,
        }),
        h('figcaption', { class: 'mz-t-cuerpo mz-ayuda' }, es.acerca.logoTexto),
      ),
      h('p', { class: 'mz-t-cuerpo' }, es.acerca.texto),
      tarjeta({ rotulo: es.acerca.codigo }, h('p', { class: 'mz-licencia' }, es.acerca.codigoLicencia)),
      // HU-17 (H-14 de la revisión del 2026-12-03): la política de privacidad, resumida.
      tarjeta(
        { rotulo: es.acerca.privacidad },
        h('p', { class: 'mz-t-cuerpo' }, es.acerca.privacidadTexto),
        h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.acerca.privacidadDetalle),
      ),
      // ADR-0051: qué contenido se escribió con IA y que falta su revisión humana.
      tarjeta({ rotulo: es.acerca.ia }, h('p', { class: 'mz-t-cuerpo' }, es.acerca.iaTexto)),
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
  /** ADR-0042: niveles en práctica, HSK 1 marcado por omisión. */
  readonly practiceLevels: readonly number[];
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
  onElegir: (campo: keyof EleccionInicial, valor: string | readonly number[]) => void;
  onSiguiente: () => void;
  onAtras: () => void;
  onSaltar: () => void;
  importar: OrigenImportar;
}): { view: HTMLElement; modelo: HTMLElement | null } {
  const grupo = (campo: keyof EleccionInicial, leyenda: string, forma: 'tarjeta' | 'pildora', opciones: readonly Opcion[]): HTMLElement =>
    grupoOpciones({ leyenda, forma, opciones, elegida: String(p.eleccion[campo]), onCambio: (valor) => { p.onElegir(campo, valor); } });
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
      grupoCasillas({
        leyenda: es.bienvenida.nivel,
        forma: 'tarjeta',
        opciones: [1, 2, 3, 4, 5, 6].map((n) => ({ valor: String(n), texto: format(es.ajustes.nivelHsk, { n }), visual: numeral(n) })),
        marcadas: p.eleccion.practiceLevels.map(String),
        onCambio: (marcadas) => { p.onElegir('practiceLevels', marcadas.map(Number)); },
      }),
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
