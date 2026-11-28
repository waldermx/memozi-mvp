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
