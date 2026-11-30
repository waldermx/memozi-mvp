import type { CharacterStrokes } from '../../application/ports';

/**
 * Dibujos estáticos del carácter con los datos de Make Me a Hanzi (1024 × 1024, eje Y hacia
 * arriba). No usan Hanzi Writer: son SVG simples que se colorean con las variables del tema.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';

function svg(viewBox: string, className: string): SVGSVGElement {
  const el = document.createElementNS(SVG_NS, 'svg');
  el.setAttribute('viewBox', viewBox);
  el.setAttribute('class', className);
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  return el;
}

function line(x1: number, y1: number, x2: number, y2: number): SVGLineElement {
  const l = document.createElementNS(SVG_NS, 'line');
  l.setAttribute('x1', String(x1));
  l.setAttribute('y1', String(y1));
  l.setAttribute('x2', String(x2));
  l.setAttribute('y2', String(y2));
  return l;
}

export type Grid = 'tian' | 'nueve';

/** Penpot «Lienzo»: cuadrícula 田 para aprender y de nueve casillas para escribir de memoria. */
export function cuadricula(kind: Grid): SVGSVGElement {
  const el = svg('0 0 300 300', `mz-cuadricula mz-cuadricula--${kind}`);
  const cuts = kind === 'tian' ? [150] : [100, 200];
  for (const c of cuts) {
    el.append(line(c, 0, c, 300), line(0, c, 300, c));
  }
  return el;
}

/**
 * Penpot «Miniatura de orden»: el cuadro n muestra los trazos anteriores en tinta tenue, el
 * trazo n en el color de marca y los siguientes como fantasma.
 */
export function miniaturaOrden(data: CharacterStrokes, n: number): SVGSVGElement {
  const el = svg('0 0 1024 1024', 'mz-miniatura');
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('transform', 'translate(0, 900) scale(1, -1)');
  data.strokes.forEach((d, i) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', i < n ? 'mz-miniatura__hecho' : i === n ? 'mz-miniatura__actual' : 'mz-miniatura__fantasma');
    g.append(path);
  });
  el.append(g);
  return el;
}
