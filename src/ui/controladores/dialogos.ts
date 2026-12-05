import type { ContentWord } from '../../application/ports';
import { es } from '../../i18n/es';
import { format } from '../../i18n/format';
import { boton, dialogo, tarjeta } from '../componentes';
import { h } from '../dom';
import { encadenar, type Animacion } from '../escritura/cadena';
import { ordenDeTrazos } from '../sesion';
import type { Pieza } from './contexto';

/**
 * Diálogos modales de la app (H-13 y ADR-0052). Cada uno devuelve una promesa que se resuelve al
 * cerrarse, con un botón o con Escape (ADR-0025).
 */

/** Monta un carácter animado en un contenedor (en producción, `mountAnimated` de Hanzi Writer). */
export type MontarAnimado = (container: HTMLElement, character: string, data: Pieza['data']) => Animacion;

/** Muestra un diálogo modal y espera a que se cierre (con un botón o con Escape). */
export function abrirDialogo(d: HTMLDialogElement): Promise<void> {
  return new Promise((resolve) => {
    document.body.append(d);
    d.addEventListener('close', () => { d.remove(); resolve(); }, { once: true });
    d.showModal();
  });
}

export interface Confirmacion {
  readonly titulo: string;
  readonly texto: string;
  readonly cancelar: string;
  readonly aceptar: string;
}

/**
 * Diálogo de confirmación (ADR-0025): el botón que no hace nada tiene el foco inicial y Escape
 * cancela. Devuelve si se aceptó.
 */
export async function confirmar(t: Confirmacion): Promise<boolean> {
  let aceptado = false;
  const d = dialogo(
    { etiqueta: t.titulo },
    h('h2', { class: 'mz-dialogo__titulo' }, t.titulo),
    h('p', { class: 'mz-t-cuerpo' }, t.texto),
    h(
      'div',
      { class: 'mz-dialogo__acciones' },
      boton({ texto: t.cancelar, variante: 'secundario', onClick: () => { d.close(); } }),
      boton({ texto: t.aceptar, variante: 'primario', onClick: () => { aceptado = true; d.close(); } }),
    ),
  );
  await abrirDialogo(d);
  return aceptado;
}

/** ADR-0050: el estudiante elige la cantidad y ve el aviso antes de empezar; `null` si cancela. */
export async function pedirPalabrasExtra(disponibles: number, sugeridas: number): Promise<number | null> {
  const idCantidad = 'mz-aprendizaje-extra-cantidad';
  const idAviso = 'mz-aprendizaje-extra-aviso';
  const idDisponibles = 'mz-aprendizaje-extra-disponibles';
  const entrada = h('input', {
    id: idCantidad,
    class: 'mz-aprendizaje-extra__cantidad',
    type: 'number',
    min: '1',
    max: String(disponibles),
    step: '1',
    value: String(Math.min(disponibles, Math.max(1, sugeridas))),
    required: true,
    autofocus: true,
    'aria-describedby': `${idAviso} ${idDisponibles}`,
  });
  let cantidad: number | null = null;
  const d = dialogo(
    { etiqueta: es.inicio.aprendizajeExtraTitulo },
    h('h2', { class: 'mz-dialogo__titulo' }, es.inicio.aprendizajeExtraTitulo),
    h('p', { id: idAviso, class: 'mz-t-cuerpo mz-aprendizaje-extra__aviso', role: 'note' }, es.inicio.aprendizajeExtraAviso),
  );
  const formulario = h('form', {
    class: 'mz-aprendizaje-extra',
    onsubmit: (evento: Event) => {
      evento.preventDefault();
      const valor = entrada.valueAsNumber;
      if (!entrada.checkValidity() || !Number.isSafeInteger(valor)) {
        entrada.reportValidity();
        return;
      }
      cantidad = valor;
      d.close();
    },
  });
  formulario.append(
    h('label', { class: 'mz-aprendizaje-extra__etiqueta', for: idCantidad }, es.inicio.aprendizajeExtraPregunta),
    entrada,
    h('p', { id: idDisponibles, class: 'mz-ayuda mz-aprendizaje-extra__disponibles' }, format(es.inicio.aprendizajeExtraDisponibles, { n: disponibles })),
    h('div', { class: 'mz-dialogo__acciones' },
      boton({ texto: es.comun.cancelar, variante: 'secundario', onClick: () => { d.close(); } }),
      h('button', { type: 'submit', class: 'mz-boton mz-boton--primario' }, es.inicio.aprendizajeExtraIniciar),
    ),
  );
  d.append(formulario);
  await abrirDialogo(d);
  return cantidad;
}

/**
 * ADR-0043: los trazos de la palabra en una ventana, con su orden; «Repetir» vuelve a animarlos.
 * `animarAlAbrir` es falso si el sistema pide reducir el movimiento.
 */
export async function ventanaTrazos(word: ContentWord, piezas: readonly Pieza[], montar: MontarAnimado, animarAlAbrir: boolean): Promise<void> {
  const modelos = piezas.map(() => h('div', { class: 'mz-lienzo mz-lienzo--modelo' }));
  let animar = (): void => undefined;
  const d = dialogo(
    { etiqueta: format(es.sesion.trazosDe, { palabra: word.simplified }) },
    h('h2', { class: 'mz-dialogo__titulo' }, format(es.sesion.trazosDe, { palabra: word.simplified })),
    h('div', { class: 'mz-presentacion__modelos', role: 'img', 'aria-label': word.simplified, lang: 'zh-Hans' }, ...modelos),
    tarjeta({ rotulo: es.sesion.ordenTrazos }, ordenDeTrazos(piezas)),
    h('div', { class: 'mz-dialogo__acciones' },
      boton({ texto: es.sesion.repetir, variante: 'secundario', onClick: () => { animar(); } }),
      boton({ texto: es.sesion.cerrar, variante: 'primario', onClick: () => { d.close(); } })),
  );
  const cerrada = abrirDialogo(d);
  animar = encadenar(piezas.map((p, i) => montar(modelos[i] ?? d, p.character, p.data)));
  if (animarAlAbrir) {
    animar();
  }
  await cerrada;
}
