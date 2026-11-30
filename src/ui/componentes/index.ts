/** Componentes de la biblioteca de Penpot (esqueleto). */
import type { IconName } from './iconos-datos';
type Click = () => void;
const stub = (): HTMLElement => document.createElement('div');
export function icono(_name: IconName): SVGSVGElement {
  return document.createElementNS('http://www.w3.org/2000/svg', 'svg');
}
export function boton(_p: { texto: string; variante: 'primario' | 'secundario'; onClick: Click }): HTMLButtonElement {
  return document.createElement('button');
}
export function botonIcono(_p: { icono: IconName; etiqueta: string; onClick: Click }): HTMLButtonElement {
  return document.createElement('button');
}
export function botonHerramienta(_p: { icono: IconName; texto: string; presionado?: boolean; onClick: Click }): HTMLButtonElement {
  return document.createElement('button');
}
export function barraSuperior(_p: { actual: number; total: number; etiquetaCerrar: string; etiquetaProgreso: string; onCerrar: Click }): HTMLElement {
  return stub();
}
export function indicadorPasos(_p: { total: number; actual: number; etiqueta: string }): HTMLElement {
  return stub();
}
export function aviso(_texto: string): HTMLElement {
  return stub();
}
export type EstadoPalabra = 'nuevo' | 'aprendiendo' | 'aprendido';
export function casilla(_p: { hanzi: string; pinyin: string; estado: EstadoPalabra; etiquetaEstado: string; onClick: Click }): HTMLButtonElement {
  return document.createElement('button');
}
export function chip(_p: { texto: string; elegido: boolean; onClick: Click }): HTMLButtonElement {
  return document.createElement('button');
}
export function tarjeta(_p: { rotulo?: string; acento?: boolean }, ..._hijos: (Node | string)[]): HTMLElement {
  return stub();
}
export function navegacion(_p: { etiqueta: string; activa: string; destinos: readonly { id: string; texto: string; icono: IconName; onClick: Click }[] }): HTMLElement {
  return stub();
}
export function sello(_texto: string): HTMLElement {
  return stub();
}
