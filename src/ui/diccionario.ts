import type { CharacterStrokes, ContentWord } from '../application/ports';
import type { NextReview, WordStatus } from '../domain/word-status';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { barraTitulo, boton, botonIcono, casilla, chip, estampa, icono, tarjeta } from './componentes';
import { h } from './dom';

/**
 * Diccionario y ficha según Penpot («Diccionario» y «Ficha del carácter»).
 * HU-01: la pantalla de lecciones es el diccionario agrupado por nivel y lección, con filtros.
 */

export const ESTADOS: readonly WordStatus[] = ['nuevo', 'aprendiendo', 'aprendido'];

export const ETIQUETA_ESTADO: Readonly<Record<WordStatus, string>> = {
  nuevo: es.estados.nuevo,
  aprendiendo: es.estados.aprendiendo,
  aprendido: es.estados.aprendido,
};

export interface Filtros {
  readonly niveles: readonly number[];
  readonly estados: readonly WordStatus[];
}

export interface LeccionVista {
  readonly titulo: string;
  /** ADR-0038: el tema de la lección («Saludos y disculpas»). */
  readonly tema?: string;
  /** ADR-0042: nivel de la lección, para la barra «Agregar HSK n a la práctica». */
  readonly nivel?: number;
  readonly palabras: readonly { readonly palabra: ContentWord; readonly estado: WordStatus }[];
}

function rejilla(palabras: LeccionVista['palabras'], onAbrir: (id: string) => void): HTMLElement {
  return h(
    'ul',
    { class: 'mz-rejilla' },
    ...palabras.map(({ palabra, estado }) =>
      h(
        'li',
        // Pedido n.º 25: todas las celdas iguales; ya no hay celdas anchas para las palabras largas.
        { class: 'mz-rejilla__celda' },
        casilla({ hanzi: palabra.simplified, pinyin: palabra.pinyin, estado, etiquetaEstado: ETIQUETA_ESTADO[estado], onClick: () => { onAbrir(palabra.id); } }),
      ),
    ),
  );
}

/** Lista de lecciones (o de resultados) que el controlador vuelve a pintar al filtrar o buscar. */
/** ADR-0042: los niveles en práctica y el cambio de uno; la barra solo aparece sin búsqueda. */
export interface PracticaVista {
  readonly niveles: readonly number[];
  readonly onAlternar: (nivel: number) => void;
}

function barraDeNivel(nivel: number, practica: PracticaVista): HTMLElement {
  const enPractica = practica.niveles.includes(nivel);
  return h(
    'div',
    { class: 'mz-nivel-practica' },
    h('p', { class: 'mz-t-rotulo mz-nivel-practica__texto' }, format(enPractica ? es.diccionario.nivelEnPractica : es.diccionario.nivelFuera, { n: nivel })),
    boton({
      texto: format(enPractica ? es.diccionario.quitarNivel : es.diccionario.agregarNivel, { n: nivel }),
      variante: enPractica ? 'secundario' : 'primario',
      onClick: () => { practica.onAlternar(nivel); },
    }),
  );
}

export function contenidoDiccionario(p: { lecciones: readonly LeccionVista[]; busqueda: string; onAbrir: (id: string) => void; practica?: PracticaVista }): HTMLElement[] {
  const conPalabras = p.lecciones.filter((l) => l.palabras.length > 0);
  if (conPalabras.length === 0) {
    return [h('p', { class: 'mz-t-cuerpo mz-vacio', role: 'status' }, p.busqueda.trim() === '' ? es.diccionario.sinPalabras : es.diccionario.sinResultados)];
  }
  let nivelAnterior: number | undefined;
  return conPalabras.flatMap((l) => {
    const barra =
      p.practica === undefined || l.nivel === undefined || l.nivel === nivelAnterior ? [] : [barraDeNivel(l.nivel, p.practica)];
    nivelAnterior = l.nivel;
    return [...barra, h(
      'section',
      { class: 'mz-leccion' },
      h('h2', { class: 'mz-t-rotulo mz-leccion__titulo' }, l.titulo),
      l.tema === undefined ? null : h('p', { class: 'mz-t-cuerpo mz-leccion__tema' }, l.tema),
      rejilla(l.palabras, p.onAbrir),
    )];
  });
}

export function diccionarioView(p: {
  filtros: Filtros;
  busqueda: string;
  /** RF-15 y ADR-0041: los seis niveles del catálogo. */
  niveles: readonly number[];
  onFiltroNivel: (nivel: number) => void;
  onFiltroEstado: (estado: WordStatus) => void;
  onBuscar: (texto: string) => void;
}): { view: HTMLElement; resultados: HTMLElement } {
  // Pedido n.º 3: la lista es el único contenedor con desplazamiento.
  const resultados = h('div', { class: 'mz-diccionario__resultados mz-diccionario__lista' });
  const input = h('input', {
    type: 'search',
    name: 'buscar',
    autocomplete: 'off',
    placeholder: es.diccionario.buscarEjemplo,
    'aria-label': es.diccionario.buscar,
    oninput: (ev: Event) => { p.onBuscar((ev.target as HTMLInputElement).value); },
  });
  input.value = p.busqueda;
  const view = h(
    'section',
    { class: 'mz-pantalla mz-diccionario', 'aria-labelledby': 'titulo-diccionario' },
    h('h1', { id: 'titulo-diccionario', class: 'mz-t-titulo-de-panel' }, es.diccionario.titulo),
    h('label', { class: 'mz-buscador' }, icono('search'), input),
    h(
      'div',
      { class: 'mz-filtros', role: 'group', 'aria-label': es.diccionario.filtros },
      ...p.niveles.map((n) => chip({ texto: format(es.diccionario.nivel, { n }), elegido: p.filtros.niveles.includes(n), onClick: () => { p.onFiltroNivel(n); } })),
      ...ESTADOS.map((e) => chip({ texto: ETIQUETA_ESTADO[e], elegido: p.filtros.estados.includes(e), onClick: () => { p.onFiltroEstado(e); } })),
    ),
    resultados,
  );
  return { view, resultados };
}

export function proximoTexto(proximo: NextReview): string {
  if (proximo.kind === 'sin-estudiar') {
    return es.ficha.sinEstudiar;
  }
  if (proximo.dias === 0) {
    return es.ficha.hoy;
  }
  return proximo.dias === 1 ? es.ficha.manana : format(es.ficha.enDias, { n: proximo.dias });
}

/** ADR-0039: el origen se corta con «Leer más» solo si pasa de este largo. */
export const LARGO_ORIGEN = 140;

let siguienteOrigen = 0;

/**
 * ADR-0039 y ADR-0048 (B1 y B2 de Penpot): por cada carácter distinto de la palabra, su significado
 * solo, su radical con el significado y, si Make Me a Hanzi trae pista, el «Origen». Sin nada que
 * mostrar, no hay tarjeta.
 */
export function caracteresView(piezas: readonly { character: string; data: CharacterStrokes }[]): HTMLElement | null {
  const vistos = new Set<string>();
  const items = piezas.flatMap(({ character, data }) => {
    if (vistos.has(character) || (data.radical === undefined && data.etymology === undefined && data.meaning === undefined)) {
      return [];
    }
    vistos.add(character);
    const significado =
      data.meaning === undefined
        ? null
        : h(
            'p',
            { class: 'mz-caracter__significado' },
            h('span', { class: 'mz-caracter__clave' }, es.ficha.significado),
            ' ',
            h('span', { class: 'mz-caracter__valor' }, data.meaning),
          );
    const radical =
      data.radical === undefined
        ? null
        : h(
            'p',
            { class: 'mz-caracter__radical' },
            h('span', { class: 'mz-caracter__clave' }, es.ficha.radical),
            ' ',
            h(
              'span',
              { class: 'mz-caracter__valor' },
              h('span', { lang: 'zh-Hans' }, data.radical),
              data.radicalMeaning === undefined ? '' : ` · ${data.radicalMeaning}`,
            ),
          );
    let origen: HTMLElement | null = null;
    const ety = data.etymology;
    if (ety !== undefined) {
      const partes =
        ety.semantic !== undefined && ety.phonetic !== undefined
          ? h('span', { class: 'mz-caracter__partes', lang: 'es' }, format(es.ficha.partes, { semantica: ety.semantic, fonetica: ety.phonetic }))
          : null;
      // En los pictofonéticos, la pista de una sola palabra traduce la parte semántica (杯 → «árbol»).
      const pista =
        partes !== null && ety.semantic !== undefined && !/\s/.test(ety.hint)
          ? format(es.ficha.quiereDecir, { parte: ety.semantic, texto: ety.hint.charAt(0).toLocaleLowerCase('es') + ety.hint.slice(1) })
          : ety.hint;
      const texto = h('p', { class: 'mz-caracter__pista', id: `mz-origen-${String(++siguienteOrigen)}` }, ...(partes === null ? [] : [partes, ' ']), pista);
      const largo = texto.textContent.length > LARGO_ORIGEN;
      let leer: HTMLElement | null = null;
      if (largo) {
        texto.classList.add('mz-caracter__pista--corta');
        leer = h('button', { type: 'button', class: 'mz-saltar', 'aria-expanded': 'false', 'aria-controls': texto.id }, es.ficha.leerMas);
        const boton = leer;
        boton.addEventListener('click', () => {
          const abierto = boton.getAttribute('aria-expanded') !== 'true';
          boton.setAttribute('aria-expanded', String(abierto));
          boton.textContent = abierto ? es.ficha.leerMenos : es.ficha.leerMas;
          texto.classList.toggle('mz-caracter__pista--corta', !abierto);
        });
      }
      origen = h(
        'div',
        { class: 'mz-caracter__origen' },
        h('h4', { class: 'mz-caracter__rotulo mz-t-etiqueta' }, h('span', {}, es.ficha.origen), ' · ', h('span', {}, es.ficha.tipos[ety.type])),
        texto,
        leer,
      );
    }
    return [
      h(
        'li',
        { class: 'mz-caracter' },
        h('h3', { class: 'mz-caracter__hanzi', lang: 'zh-Hans' }, character),
        h('div', { class: 'mz-caracter__datos' }, significado, radical, origen),
      ),
    ];
  });
  if (items.length === 0) {
    return null;
  }
  // ADR-0051: el significado, el radical y el origen de todos los niveles son borrador escrito con IA.
  const card = tarjeta({ rotulo: es.ficha.caracteres }, h('ul', { class: 'mz-caracteres' }, ...items), notaBorradorIa(es.ficha.caracteresIa));
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', es.ficha.caracteres);
  return card;
}

/** ADR-0051 y N-05: nota discreta (texto atenuado, RNF-04) de que el texto de al lado es borrador de IA. */
function notaBorradorIa(texto: string): HTMLElement {
  return h('p', { class: 'mz-ayuda mz-borrador-ia' }, texto);
}

function botonVerTrazos(onClick: () => void): HTMLButtonElement {
  const botonTrazos = boton({ texto: es.sesion.verTrazos, variante: 'secundario', onClick });
  botonTrazos.classList.add('mz-ficha__ver-trazos');
  return botonTrazos;
}

/** Penpot «Ficha del carácter», para una palabra de uno o varios caracteres (HU-10). */
export function fichaView(p: {
  palabra: ContentWord;
  piezas: readonly { character: string; data: CharacterStrokes }[];
  estado: WordStatus;
  proximo: NextReview;
  relacionadas: readonly ContentWord[];
  onVolver: () => void;
  onVerTrazos: () => void;
  onPracticar: () => void;
  onAbrir: (id: string) => void;
  /** HU-18 y ADR-0036: solo si la palabra tiene grabación o hay voz local, y el audio está activado. */
  onEscuchar?: () => void;
  /** Tabla 7 y ADR-0032: una palabra sin empezar se puede agregar a mi estudio. */
  estudio: 'agregar' | 'agregada' | null;
  onAgregar: () => void;
}): { view: HTMLElement; modelos: HTMLElement[] } {
  const modelos = p.piezas.map(() => h('div', { class: 'mz-lienzo mz-lienzo--modelo' }));
  const trazos = p.piezas.map((x) => x.data.strokes.length).join(' + ');
  const view = h(
    'section',
    { class: 'mz-pantalla mz-ficha', 'aria-labelledby': 'titulo-ficha' },
    barraTitulo(
      { titulo: es.ficha.titulo, etiquetaVolver: es.ficha.volver, onVolver: p.onVolver },
      // Penpot «Ficha del carácter»: el altavoz a la derecha de la barra.
      p.onEscuchar === undefined ? undefined : botonIcono({ icono: 'audio', etiqueta: es.ficha.escuchar, onClick: p.onEscuchar }),
    ),
    h(
      'div',
      { class: 'mz-ficha__cuerpo' },
      tarjeta(
        { acento: true },
        h(
          'div',
          { class: 'mz-presentacion' },
          h('div', { class: 'mz-presentacion__modelos', role: 'img', 'aria-label': p.palabra.simplified, lang: 'zh-Hans' }, ...modelos),
          h(
            'div',
            { class: 'mz-presentacion__datos' },
            h('h2', { id: 'titulo-ficha', class: 'mz-t-pinyin-de-ficha mz-pinyin' }, p.palabra.pinyin),
            h('p', { class: 'mz-t-etiqueta mz-dato' }, format(es.diccionario.nivel, { n: p.palabra.level })),
            h('p', { class: 'mz-t-etiqueta mz-dato' }, h('span', { class: 'mz-dato__clave' }, es.ficha.trazos), ' ', h('b', {}, trazos)),
          ),
          p.estado === 'nuevo' ? estampa(es.ficha.estampa, es.ficha.nueva) : null,
        ),
      ),
      tarjeta(
        { rotulo: es.ficha.definicion },
        h('p', { class: 'mz-t-definicion' }, p.palabra.definition),
        p.palabra.definitionDraft === true ? notaBorradorIa(es.ficha.definicionIa) : null,
      ),
      caracteresView(p.piezas),
      botonVerTrazos(p.onVerTrazos),
      p.relacionadas.length > 0
        ? tarjeta(
            { rotulo: es.ficha.palabras },
            h(
              'ul',
              { class: 'mz-filas' },
              ...p.relacionadas.map((w) =>
                h(
                  'li',
                  {},
                  h(
                    'button',
                    { type: 'button', class: 'mz-fila', onclick: () => { p.onAbrir(w.id); } },
                    h('span', { class: 'mz-fila__hanzi', lang: 'zh-Hans' }, w.simplified),
                    h('span', { class: 'mz-fila__pinyin' }, w.pinyin),
                    h('span', { class: 'mz-fila__significado' }, w.definition),
                  ),
                ),
              ),
            ),
          )
        : null,
      tarjeta(
        { rotulo: es.ficha.proximoRepaso },
        h('p', { class: 'mz-t-valor-destacado mz-proximo' }, proximoTexto(p.proximo)),
        p.estudio === 'agregar' ? boton({ texto: es.ficha.agregar, variante: 'secundario', onClick: p.onAgregar }) : null,
        p.estudio === 'agregada' ? h('p', { class: 'mz-t-cuerpo', role: 'status' }, es.ficha.agregada) : null,
      ),
      h('p', { class: 'mz-t-cuerpo mz-ayuda' }, es.ficha.noRegistra),
    ),
    h('div', { class: 'mz-sesion__pie' }, boton({ texto: es.ficha.practicar, variante: 'primario', onClick: p.onPracticar }, ' ', h('span', { lang: 'zh-Hans' }, p.palabra.simplified))),
  );
  return { view, modelos };
}

/**
 * Ficha dentro de la sesión (pedido n.º 8, ADR-0025): se abre en un diálogo sobre el ejercicio, que
 * queda intacto en el mismo trazo. Muestra también radicales, origen y datos del repaso.
 */
export function fichaSesionView(p: {
  palabra: ContentWord;
  piezas: readonly { character: string; data: CharacterStrokes }[];
  proximo: NextReview;
  relacionadas: readonly ContentWord[];
  onEscuchar?: () => void;
  onVerTrazos: () => void;
  onVolver: () => void;
  onAbrir: (id: string) => void;
}): { view: HTMLElement; modelos: HTMLElement[] } {
  const modelos = p.piezas.map(() => h('div', { class: 'mz-lienzo mz-lienzo--modelo' }));
  const view = h(
    'div',
    { class: 'mz-ficha mz-ficha--sesion' },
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
          h('p', { class: 'mz-t-etiqueta' }, format(es.diccionario.nivel, { n: p.palabra.level })),
          h('p', { class: 'mz-t-etiqueta' }, `${es.ficha.trazos} ${p.piezas.map((x) => x.data.strokes.length).join(' + ')}`),
          h('p', { class: 'mz-t-significado mz-significado' }, p.palabra.definition),
          p.palabra.definitionDraft === true ? notaBorradorIa(es.ficha.definicionIa) : null,
        ),
      ),
    ),
    p.onEscuchar === undefined ? null : boton({ texto: es.sesion.audio, variante: 'secundario', onClick: p.onEscuchar }),
    caracteresView(p.piezas),
    botonVerTrazos(p.onVerTrazos),
    p.relacionadas.length === 0 ? null : tarjeta(
      { rotulo: es.ficha.palabras },
      h('ul', { class: 'mz-filas' }, ...p.relacionadas.map((w) => h('li', {}, h('button', { type: 'button', class: 'mz-fila', onclick: () => { p.onAbrir(w.id); } },
        h('span', { class: 'mz-fila__hanzi', lang: 'zh-Hans' }, w.simplified),
        h('span', { class: 'mz-fila__pinyin' }, w.pinyin),
        h('span', { class: 'mz-fila__significado' }, w.definition))))),
    ),
    tarjeta({ rotulo: es.ficha.proximoRepaso }, h('p', { class: 'mz-t-valor-destacado mz-proximo' }, proximoTexto(p.proximo))),
    boton({ texto: es.sesion.volverEjercicio, variante: 'primario', onClick: p.onVolver }),
  );
  return { view, modelos };
}
