import type { CharacterStrokes, ContentWord } from '../application/ports';
import type { CanvasTool } from '../domain/canvas-tools';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { barraSuperior, boton, botonHerramienta, indicadorPasos, tarjeta } from './componentes';
import { h } from './dom';
import { caracteresView } from './diccionario';
import { miniaturaOrden } from './escritura/dibujo';
import type { Stage } from './escritura/hanzi-writer-quiz';

/**
 * Pantallas de la sesión de estudio según Penpot («Aprendizaje 1 a 4» y «Repaso»; Figura 3).
 * Solo construyen el DOM: el controlador monta Hanzi Writer cuando la vista ya está en la página.
 */

export interface Progreso {
  readonly actual: number;
  readonly total: number;
}

export interface Pasos {
  readonly total: number;
  readonly actual: number;
  readonly nombre: string;
}

const ETIQUETA_ETAPA: Readonly<Record<Stage, string>> = {
  guia: es.sesion.guia,
  contorno: es.sesion.contorno,
  lienzo: es.sesion.enBlanco,
};

// ADR-0018: en el repaso el lienzo en blanco se rotula «De memoria». Desde el sprint 4 un repaso ya no
// pasa por el contorno (§3.4); si alguna vez lo hiciera, conservaría su nombre.
export function etiquetaEtapa(stage: Stage, tipo: 'new' | 'review'): string {
  return tipo === 'review' && stage === 'lienzo' ? es.sesion.memoria : ETIQUETA_ETAPA[stage];
}

/**
 * Pedido n.º 10: una misma sesión mezcla palabras en aprendizaje y en repaso (Figura 3). La barra
 * superior lo dice con texto, no solo con el color ni con el rótulo de la etapa (RNF-04).
 */
function cabecera(progreso: Progreso, tipo: 'new' | 'review', onSalir: () => void): HTMLElement {
  return barraSuperior(
    {
      actual: progreso.actual,
      total: progreso.total,
      etiquetaCerrar: es.sesion.salir,
      etiquetaProgreso: format(es.sesion.progresoSesion, { actual: progreso.actual, total: progreso.total }),
      onCerrar: onSalir,
    },
    h('span', { class: 'mz-modo mz-t-etiqueta', 'data-modo': tipo }, tipo === 'new' ? es.sesion.aprendizaje : es.sesion.repaso),
  );
}

function pasos(p: Pasos): HTMLElement {
  return indicadorPasos({ total: p.total, actual: p.actual, etiqueta: format(es.sesion.paso, { n: p.actual, total: p.total, nombre: p.nombre }) });
}

/** Miniaturas del orden de trazos de cada carácter (Penpot «Miniatura de orden»). */
export function ordenDeTrazos(piezas: readonly { character: string; data: CharacterStrokes }[]): HTMLElement {
  return h(
    'div',
    { class: 'mz-orden' },
    ...piezas.map(({ character, data }) =>
      h(
        'ol',
        { class: 'mz-orden__fila', lang: 'zh-Hans' },
        ...data.strokes.map((_, i) =>
          h('li', { class: 'mz-orden__cuadro', 'aria-label': format(es.sesion.ordenMiniatura, { caracter: character, n: i + 1, total: data.strokes.length }) }, miniaturaOrden(data, i)),
        ),
      ),
    ),
  );
}

let siguientePanelCaracteres = 0;

/** ADR-0048: el significado por carácter queda contraído en la presentación y se abre a petición. */
function significadosPorCaracter(piezas: readonly { character: string; data: CharacterStrokes }[]): HTMLElement | null {
  const contenido = caracteresView(piezas);
  if (contenido === null) { return null; }
  const id = `mz-sesion-significados-${String(++siguientePanelCaracteres)}`;
  contenido.id = id;
  contenido.hidden = true;
  const botonSignificado = h('button', {
    type: 'button',
    class: 'mz-boton mz-boton--secundario mz-sesion__ver-significado',
    'aria-expanded': 'false',
    'aria-controls': id,
    onclick: () => {
      const expandir = botonSignificado.getAttribute('aria-expanded') !== 'true';
      botonSignificado.setAttribute('aria-expanded', String(expandir));
      contenido.hidden = !expandir;
    },
  }, es.sesion.verSignificadoCaracter);
  return h('div', { class: 'mz-sesion__significados' }, botonSignificado, contenido);
}

/** Penpot «Aprendizaje 1 · Presentación» (ADR-0021): el carácter, su orden y «Empezar a trazar». */
export function presentacionView(p: {
  palabra: ContentWord;
  piezas: readonly { character: string; data: CharacterStrokes }[];
  progreso: Progreso;
  pasos: Pasos;
  onSalir: () => void;
  onYaMeLaSe: () => void;
  onEmpezar: () => void;
}): { view: HTMLElement; modelos: HTMLElement[] } {
  const modelos = p.piezas.map(() => h('div', { class: 'mz-lienzo mz-lienzo--modelo' }));
  const view = h(
    'section',
    { class: 'mz-pantalla mz-sesion', 'aria-label': es.sesion.palabraNueva },
    cabecera(p.progreso, 'new', p.onSalir),
    h(
      'div',
      { class: 'mz-sesion__cuerpo' },
      tarjeta(
        { acento: true },
        h(
          'div',
          { class: 'mz-presentacion' },
          h('div', { class: 'mz-presentacion__modelos', role: 'img', 'aria-label': p.palabra.simplified, lang: 'zh-Hans' }, ...modelos),
          h(
            'div',
            { class: 'mz-presentacion__datos' },
            h('p', { class: 'mz-t-pinyin-de-ficha mz-pinyin' }, p.palabra.pinyin),
            h('p', { class: 'mz-t-significado mz-significado' }, p.palabra.definition),
          ),
        ),
      ),
      significadosPorCaracter(p.piezas),
      pasos(p.pasos),
    ),
    h('div', { class: 'mz-sesion__pie' },
      boton({ texto: es.sesion.yaMeLaSe, variante: 'secundario', onClick: p.onYaMeLaSe }),
      boton({ texto: es.sesion.empezarTrazar, variante: 'primario', onClick: p.onEmpezar })),
  );
  return { view, modelos };
}

export interface TrazoView {
  readonly view: HTMLElement;
  readonly lienzo: HTMLElement;
  /** Fila de herramientas; el mensaje se aparta de ella (ADR-0022). */
  readonly herramientas: HTMLElement;
  /**
   * Pedido n.º 9 y HU-04 (Penpot «Repaso · carácter terminado»): al terminar la palabra, el pie deja
   * las herramientas y muestra el próximo repaso con «Continuar» o permite salir.
   */
  readonly cerrar: (detalle: string) => Promise<'continuar' | 'salir'>;
  /** Conserva la salida confirmada aunque llegue antes de mostrar el cierre. */
  readonly salir: () => void;
}

/** Penpot «Aprendizaje 2 a 4» y «Repaso»: consigna, lienzo, pasos y herramientas. */
export function trazoView(p: {
  palabra: ContentWord;
  tipo: 'new' | 'review';
  stage: Stage;
  indice: number;
  progreso: Progreso;
  pasos: Pasos;
  /** ADR-0025: las herramientas que tocan en la etapa (canvasTools). */
  herramientas: readonly CanvasTool[];
  onSalir: () => void;
  onVerTrazos: () => void;
  onPista: () => void;
  onDiccionario: () => void;
  onAudio: () => void;
  /** ADR-0044: «No me lo sé» en el repaso. */
  onNoLaSe: () => void;
}): TrazoView {
  const pinyin = h('p', { class: p.tipo === 'review' ? 'mz-t-pinyin-grande mz-pinyin' : 'mz-t-pinyin-de-practica mz-pinyin' }, p.palabra.pinyin);
  const consigna =
    p.tipo === 'new'
      ? h(
          'div',
          { class: 'mz-consigna' },
          // Pedido del autor (sprint 5): en el lienzo en blanco se escribe de memoria, así que el carácter no
          // se muestra; quedan el pinyin y el significado en el mismo lugar (Penpot lo muestra: propuesta n.º 24).
          // Pedido n.º 26: la palabra cabe en una línea; el carácter se achica según cuántos tenga.
          p.stage === 'lienzo'
            ? null
            : h(
                'span',
                { class: 'mz-consigna__hanzi', lang: 'zh-Hans', 'data-caracteres': String(Math.min(p.palabra.characters.length, 4)) },
                h('span', { class: 'mz-consigna__glifo' }, p.palabra.simplified),
              ),
          h('div', { class: 'mz-consigna__texto' }, pinyin, h('p', { class: 'mz-t-significado mz-significado' }, p.palabra.definition)),
        )
      : // HU-04: en el repaso se muestran el pinyin y el significado, no el carácter.
        h('div', { class: 'mz-consigna mz-consigna--repaso' }, pinyin, h('p', { class: 'mz-t-significado mz-significado' }, p.palabra.definition));
  const total = p.palabra.characters.length;
  const lienzo = h('div', { class: 'mz-lienzo', role: 'img', 'aria-label': format(es.sesion.lienzo, { n: p.indice + 1, total }) });
  const herramienta = (t: CanvasTool): HTMLButtonElement => {
    switch (t.tool) {
      case 'verTrazos':
        return botonHerramienta({ icono: 'play', texto: es.sesion.verTrazos, onClick: p.onVerTrazos });
      case 'pista':
        return botonHerramienta({ icono: 'eye', texto: es.sesion.pistaBoton, onClick: p.onPista });
      case 'diccionario':
        return botonHerramienta({ icono: 'dict', texto: es.sesion.diccionario, onClick: p.onDiccionario });
      case 'audio':
        return botonHerramienta({ icono: 'audio', texto: es.sesion.audio, onClick: p.onAudio });
      case 'noLaSe':
        return botonHerramienta({ icono: 'x', texto: es.sesion.noLaSe, onClick: p.onNoLaSe });
    }
  };
  const herramientas = h(
    'div',
    { class: 'mz-sesion__pie mz-herramientas', role: 'group', 'aria-label': es.sesion.herramientas },
    ...p.herramientas.map(herramienta),
  );
  const view = h(
    'section',
    { class: 'mz-pantalla mz-sesion', 'aria-label': p.tipo === 'new' ? es.sesion.palabraNueva : es.sesion.repaso },
    cabecera(p.progreso, p.tipo, p.onSalir),
    h('div', { class: 'mz-sesion__cuerpo' }, consigna, lienzo, pasos(p.pasos)),
    herramientas,
  );
  let salidaConfirmada = false;
  let resolverCierre: ((resultado: 'continuar' | 'salir') => void) | undefined;
  return {
    view,
    lienzo,
    herramientas,
    salir: () => {
      salidaConfirmada = true;
      resolverCierre?.('salir');
    },
    cerrar: (detalle) =>
      new Promise((resolve) => {
        if (salidaConfirmada) {
          resolve('salir');
          return;
        }
        resolverCierre = resolve;
        const continuar = boton({ texto: es.sesion.continuar, variante: 'primario', onClick: () => { resolve('continuar'); } });
        herramientas.removeAttribute('role');
        herramientas.removeAttribute('aria-label');
        herramientas.className = 'mz-sesion__pie mz-cierre';
        herramientas.replaceChildren(h('p', { class: 'mz-t-cuerpo mz-cierre__detalle' }, detalle), continuar);
        // RNF-04: el foco pasa a la única acción; sin límite de tiempo (WCAG 2.2.1).
        continuar.focus();
      }),
  };
}

const MODELO_MAX_PX = 160;
const HUECO_PX = 6;

/**
 * ADR-0044, regla 2: con «No me lo sé», el lienzo muestra la palabra completa, un modelo por carácter.
 * Devuelve los modelos para montar en ellos los caracteres.
 */
export function palabraCompleta(lienzo: HTMLElement, palabra: ContentWord): HTMLElement[] {
  // Los modelos se reparten el ancho del lienzo, sin pasar del tamaño de la presentación.
  const n = palabra.characters.length;
  const lado = Math.floor(Math.min(MODELO_MAX_PX, (lienzo.clientWidth - 2 * HUECO_PX - (n - 1) * HUECO_PX) / n));
  // La CSP no admite el atributo style; el tamaño va por el CSSOM.
  const modelos = palabra.characters.map(() => {
    const modelo = h('div', { class: 'mz-lienzo mz-lienzo--modelo' });
    modelo.style.width = `${String(lado)}px`;
    modelo.style.height = `${String(lado)}px`;
    return modelo;
  });
  lienzo.replaceChildren(h('div', { class: 'mz-palabra-completa' }, ...modelos));
  // El lienzo ya es una imagen; su nombre pasa a ser la palabra.
  lienzo.setAttribute('aria-label', palabra.simplified);
  return modelos;
}
