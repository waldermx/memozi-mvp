/**
 * Componentes de la biblioteca de Penpot (ADR-0020). Cada función devuelve el elemento con la
 * clase `mz-*` del componente; el aspecto lo ponen `componentes.css` y las variables del tema.
 * Ningún componente lleva texto propio: los textos llegan desde src/i18n (RNF-10).
 */
import { h } from '../dom';
import { ICON_PATHS, type IconName } from './iconos-datos';

type Click = () => void;
const SVG_NS = 'http://www.w3.org/2000/svg';

/** Ícono de trazo de Penpot. Es decorativo: el nombre accesible lo da el control que lo contiene. */
export function icono(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'mz-icono');
  for (const d of ICON_PATHS[name]) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** «Botón»: primario (tinta) o secundario (contorno), ancho completo. */
export function boton(p: { texto: string; variante: 'primario' | 'secundario'; onClick: Click }, ...extra: (Node | string)[]): HTMLButtonElement {
  return h('button', { type: 'button', class: `mz-boton mz-boton--${p.variante}`, onclick: p.onClick }, p.texto, ...extra);
}

/** «Botón de ícono»: 48 × 48 px, solo ícono. */
export function botonIcono(p: { icono: IconName; etiqueta: string; onClick: Click }): HTMLButtonElement {
  return h('button', { type: 'button', class: 'mz-boton-icono', 'aria-label': p.etiqueta, onclick: p.onClick }, icono(p.icono));
}

/** «Botón de herramienta»: círculo con ícono y rótulo debajo (bajo el lienzo). */
export function botonHerramienta(p: { icono: IconName; texto: string; presionado?: boolean; onClick: Click }): HTMLButtonElement {
  const attrs: Record<string, string | Click> = { type: 'button', class: 'mz-herramienta', onclick: p.onClick };
  if (p.presionado !== undefined) {
    attrs['aria-pressed'] = String(p.presionado);
  }
  return h('button', attrs, h('span', { class: 'mz-herramienta__circulo' }, icono(p.icono)), h('span', { class: 'mz-herramienta__texto' }, p.texto));
}

/**
 * Diálogo modal (ADR-0025). Penpot no tiene componente de diálogo: se usa `<dialog>` nativo, que
 * vuelve inerte el resto de la página, atrapa el foco, cierra con Escape y lo devuelve al control
 * que lo abrió (RNF-04).
 */
export function dialogo(p: { etiqueta: string }, ...hijos: (Node | string | null)[]): HTMLDialogElement {
  return h('dialog', { class: 'mz-dialogo', 'aria-label': p.etiqueta }, ...hijos);
}

/** «Barra de progreso»: pista y relleno con el avance de la sesión. */
export function barraProgreso(p: { actual: number; total: number; etiqueta: string }): HTMLElement {
  const pct = p.total > 0 ? Math.min(100, (100 * p.actual) / p.total) : 0;
  const relleno = h('span', { class: 'mz-progreso__relleno' });
  relleno.style.width = `${String(pct)}%`;
  return h(
    'div',
    { class: 'mz-progreso', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(p.total), 'aria-valuenow': String(p.actual), 'aria-label': p.etiqueta },
    relleno,
  );
}

/** «Barra superior» de la sesión: cerrar, progreso, contador y, opcionalmente, un control a la derecha. */
export function barraSuperior(p: { actual: number; total: number; etiquetaCerrar: string; etiquetaProgreso: string; onCerrar: Click }, derecha?: HTMLElement): HTMLElement {
  return h(
    'header',
    { class: 'mz-barra-superior' },
    botonIcono({ icono: 'x', etiqueta: p.etiquetaCerrar, onClick: p.onCerrar }),
    barraProgreso({ actual: p.actual, total: p.total, etiqueta: p.etiquetaProgreso }),
    h('span', { class: 'mz-barra-superior__cuenta', 'aria-hidden': 'true' }, `${String(p.actual)} / ${String(p.total)}`),
    derecha ?? null,
  );
}

/** «Barra de título» de una pantalla secundaria: volver, título y una acción opcional. */
export function barraTitulo(p: { titulo: string; etiquetaVolver: string; onVolver: Click }, derecha?: HTMLElement): HTMLElement {
  return h(
    'header',
    { class: 'mz-barra-superior mz-barra-superior--titulo' },
    botonIcono({ icono: 'back', etiqueta: p.etiquetaVolver, onClick: p.onVolver }),
    h('h1', { class: 'mz-t-titulo-de-barra' }, p.titulo),
    derecha ?? null,
  );
}

/** «Indicador de pasos»: segmentos para presentación, guía, contorno y lienzo (ADR-0021). */
export function indicadorPasos(p: { total: number; actual: number; etiqueta: string }): HTMLElement {
  const segmentos = Array.from({ length: p.total }, (_, i) =>
    h('span', { class: i < p.actual ? 'mz-pasos__segmento mz-pasos__segmento--hecho' : 'mz-pasos__segmento' }),
  );
  return h('div', { class: 'mz-pasos', role: 'img', 'aria-label': p.etiqueta }, ...segmentos);
}

/** «Aviso y banner»: ámbar con ícono y texto, nunca rojo (guía de estilo; HU-02). */
export function aviso(texto: string): HTMLElement {
  return h('p', { class: 'mz-aviso', role: 'status' }, icono('alert'), h('span', {}, texto));
}

export type EstadoPalabra = 'nuevo' | 'aprendiendo' | 'aprendido';

/** Pedido n.º 25: tramos de longitud del pinyin (con espacios), para encogerlo sin medir el texto. */
function largoPinyin(pinyin: string): 'corto' | 'medio' | 'largo' {
  if (pinyin.length <= 6) {
    return 'corto';
  }
  return pinyin.length <= 11 ? 'medio' : 'largo';
}

/**
 * «Casilla del diccionario»: carácter, pinyin y estado; el estado también se dice con texto.
 * Pedido n.º 25: la casilla es cuadrada y todas miden lo mismo; el hanzi (de 1 a 4 caracteres) va en
 * una línea y se achica según cuántos tenga, y el pinyin se encoge por tramos (src/styles.css).
 */
export function casilla(p: { hanzi: string; pinyin: string; estado: EstadoPalabra; etiquetaEstado: string; onClick: Click }): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: `mz-casilla mz-casilla--${p.estado}`, 'aria-label': `${p.hanzi} ${p.pinyin}, ${p.etiquetaEstado}`, onclick: p.onClick },
    h('span', { class: 'mz-casilla__hanzi', lang: 'zh-Hans', 'data-caracteres': String(Math.min(Array.from(p.hanzi).length, 4)) }, p.hanzi),
    h('span', { class: 'mz-casilla__pinyin', 'data-largo': largoPinyin(p.pinyin) }, p.pinyin),
    icono(p.estado),
  );
}

/** Filtro del diccionario («Grupo de opciones» en forma de píldora). */
export function chip(p: { texto: string; elegido: boolean; onClick: Click }): HTMLButtonElement {
  return h('button', { type: 'button', class: 'mz-chip', 'aria-pressed': String(p.elegido), onclick: p.onClick }, p.elegido ? icono('check') : null, p.texto);
}

let siguienteRotulo = 0;

/**
 * «Tarjeta»: superficie con rótulo opcional; la variante de acento es la cabecera de la ficha. Con
 * `region`, el rótulo nombra la sección para los lectores de pantalla (RNF-04).
 */
export function tarjeta(p: { rotulo?: string; acento?: boolean; region?: boolean }, ...hijos: (Node | string | null)[]): HTMLElement {
  const id = `mz-rotulo-${String(++siguienteRotulo)}`;
  const nombrada = p.region === true && p.rotulo !== undefined;
  return h(
    'section',
    { class: p.acento === true ? 'mz-tarjeta mz-tarjeta--acento' : 'mz-tarjeta', ...(nombrada ? { 'aria-labelledby': id } : {}) },
    p.rotulo !== undefined ? h('h2', { class: 'mz-tarjeta__rotulo mz-t-rotulo', ...(nombrada ? { id } : {}) }, p.rotulo) : null,
    ...hijos,
  );
}

/** «Navegación»: barra inferior de cuatro destinos (Figura 1). */
export function navegacion(p: { etiqueta: string; activa: string; destinos: readonly { id: string; texto: string; icono: IconName; onClick: Click }[] }): HTMLElement {
  return h(
    'nav',
    { class: 'mz-navegacion', 'aria-label': p.etiqueta },
    ...p.destinos.map((d) => {
      const attrs: Record<string, string | Click> = { type: 'button', class: 'mz-navegacion__destino', onclick: d.onClick };
      if (d.id === p.activa) {
        attrs['aria-current'] = 'page';
      }
      return h('button', attrs, h('span', { class: 'mz-navegacion__icono' }, icono(d.icono)), h('span', { class: 'mz-navegacion__texto' }, d.texto));
    }),
  );
}

/** «Sello»: carácter en tinta de sello, un motivo de la interfaz. No es la marca: el logotipo es un mapa de bits (ADR-0054). */
export function sello(texto: string): HTMLElement {
  return h('span', { class: 'mz-sello', lang: 'zh-Hans' }, texto);
}

/** «Estampa»: sello circular inclinado, p. ej. 新字 en la ficha de una palabra nueva. */
export function estampa(texto: string, etiqueta: string): HTMLElement {
  return h('span', { class: 'mz-estampa', role: 'img', 'aria-label': etiqueta }, h('span', { lang: 'zh-Hans', 'aria-hidden': 'true' }, texto));
}

let siguienteGrupo = 0;

export interface Opcion {
  readonly valor: string;
  readonly texto: string;
  /** Línea secundaria («5 al día»). */
  readonly detalle?: string;
  /** Lo que dibuja la tarjeta encima del texto (muestra del tema, 永, puntos del ritmo). */
  readonly visual?: Node;
}

/**
 * «Tarjeta de opción» y «Grupo de opciones» de Penpot como grupo de radio nativo (RNF-04): se recorre
 * con las flechas y el lector anuncia «1 de 3». HU-11: como máximo tres opciones por ajuste.
 */
export function grupoOpciones(p: {
  leyenda: string;
  opciones: readonly Opcion[];
  elegida: string;
  forma: 'tarjeta' | 'pildora';
  /** La leyenda solo para los lectores de pantalla (la tarjeta ya tiene su rótulo). */
  leyendaOculta?: boolean;
  onCambio: (valor: string) => void;
}): HTMLFieldSetElement {
  const nombre = `mz-grupo-${String(++siguienteGrupo)}`;
  return h(
    'fieldset',
    { class: `mz-opciones mz-opciones--${p.forma}` },
    h('legend', { class: p.leyendaOculta === true ? 'mz-solo-lector' : 'mz-opciones__leyenda mz-t-etiqueta' }, p.leyenda),
    ...p.opciones.map((o) =>
      h(
        'label',
        { class: `mz-opcion mz-opcion--${p.forma}` },
        h('input', { type: 'radio', name: nombre, value: o.valor, checked: o.valor === p.elegida, class: 'mz-opcion__radio', onchange: () => { p.onCambio(o.valor); } }),
        p.forma === 'pildora' ? icono('check') : null,
        o.visual ?? null,
        h('span', { class: 'mz-opcion__texto' }, o.texto),
        o.detalle === undefined ? null : h('span', { class: 'mz-opcion__detalle' }, o.detalle),
      ),
    ),
  );
}

/**
 * ADR-0042: la misma tarjeta de opción, con casillas nativas para elegir varias (los niveles en
 * práctica). Se puede dejar sin ninguna marcada.
 */
export function grupoCasillas(p: {
  leyenda: string;
  opciones: readonly Opcion[];
  marcadas: readonly string[];
  forma: 'tarjeta' | 'pildora';
  onCambio: (marcadas: string[]) => void;
}): HTMLFieldSetElement {
  const grupo = h(
    'fieldset',
    { class: `mz-opciones mz-opciones--${p.forma}` },
    h('legend', { class: 'mz-opciones__leyenda mz-t-etiqueta' }, p.leyenda),
    ...p.opciones.map((o) =>
      h(
        'label',
        { class: `mz-opcion mz-opcion--${p.forma}` },
        h('input', { type: 'checkbox', value: o.valor, checked: p.marcadas.includes(o.valor), class: 'mz-opcion__radio', onchange: () => { avisar(); } }),
        p.forma === 'pildora' ? icono('check') : null,
        o.visual ?? null,
        h('span', { class: 'mz-opcion__texto' }, o.texto),
        o.detalle === undefined ? null : h('span', { class: 'mz-opcion__detalle' }, o.detalle),
      ),
    ),
  );
  function avisar(): void {
    p.onCambio([...grupo.querySelectorAll<HTMLInputElement>('input:checked')].map((c) => c.value));
  }
  return grupo;
}

/** Interruptor de Penpot («Audio», «Reducir movimiento») como `role="switch"` (WAI-ARIA). */
export function interruptor(p: { texto: string; activo: boolean; onCambio: (activo: boolean) => void }): HTMLButtonElement {
  const b = h(
    'button',
    { type: 'button', role: 'switch', class: 'mz-interruptor', 'aria-checked': String(p.activo) },
    h('span', { class: 'mz-interruptor__texto' }, p.texto),
    h('span', { class: 'mz-interruptor__pista', 'aria-hidden': 'true' }, h('span', { class: 'mz-interruptor__perilla' })),
  );
  b.addEventListener('click', () => {
    const activo = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', String(activo));
    p.onCambio(activo);
  });
  return b;
}

/** Fila de la cuenta de Penpot: ícono, título, descripción y flecha. */
export function fila(p: { icono: IconName; titulo: string; detalle: string; onClick: Click }): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: 'mz-fila-cuenta', onclick: p.onClick },
    icono(p.icono),
    h('span', { class: 'mz-fila-cuenta__textos' }, h('span', { class: 'mz-fila-cuenta__titulo' }, p.titulo), h('span', { class: 'mz-fila-cuenta__detalle' }, p.detalle)),
    icono('next'),
  );
}
