import type { DownloadableLevel, LevelState } from '../domain/levels';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { boton, tarjeta } from './componentes';
import { h } from './dom';

/**
 * ADR-0037: tarjeta «Más niveles» de Ajustes. Cada nivel de HSK 4 a 6 muestra cuántas palabras
 * tiene y cuánto pesa, y se descarga, se actualiza o se borra aquí. Mientras descarga, muestra el
 * avance (B6). En el APK los niveles vienen incluidos y no hay botones.
 */

export interface NivelInfo {
  readonly level: DownloadableLevel;
  readonly estado: LevelState;
  readonly palabras: number;
  readonly bytes: number;
}

/** Puerto de la interfaz: lo arma src/main.ts con la descarga, la caché y el catálogo. */
export interface NivelesApp {
  estados(): Promise<readonly NivelInfo[]>;
  /** Descarga el nivel y lo agrega al catálogo; `onAvance` recibe la fracción de 0 a 1. */
  descargar(level: DownloadableLevel, onAvance: (fraccion: number) => void): Promise<void>;
  /** Borra el nivel del dispositivo y lo quita del catálogo; el progreso no se toca. */
  borrar(level: DownloadableLevel): Promise<void>;
}

const megas = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function tamanoEnMegas(bytes: number): string {
  return megas.format(bytes / 1_000_000);
}

/** Atributo con el que la app encuentra la barra de avance de un nivel para actualizarla en su lugar. */
export const ATRIBUTO_AVANCE = 'data-avance-nivel';

export function avanceTexto(fraccion: number): string {
  return format(es.niveles.descargando, { p: Math.floor(fraccion * 100) });
}

export function masNivelesView(p: {
  niveles: readonly NivelInfo[];
  /** Niveles que se están descargando, con su avance de 0 a 1. */
  descargando: ReadonlyMap<DownloadableLevel, number>;
  onDescargar: (level: DownloadableLevel) => void;
  onBorrar: (level: DownloadableLevel) => void;
}): HTMLElement {
  const filas = p.niveles.map((n) => {
    const nombre = format(es.niveles.nivel, { n: n.level });
    const avance = p.descargando.get(n.level);
    let estado: HTMLElement;
    let acciones: HTMLElement[] = [];
    if (avance !== undefined) {
      estado = h(
        'span',
        { class: 'mz-nivel__estado' },
        h('progress', { max: '1', value: String(avance), tabindex: '-1', 'aria-label': format(es.niveles.avance, { n: n.level }), [ATRIBUTO_AVANCE]: String(n.level) }),
        h('span', { class: 'mz-nivel__avance' }, avanceTexto(avance)),
      );
    } else if (n.estado === 'incluido') {
      estado = h('span', { class: 'mz-nivel__estado' }, es.niveles.incluido);
    } else if (n.estado === 'no-descargado') {
      estado = h('span', { class: 'mz-nivel__estado' });
      acciones = [boton({ texto: es.niveles.descargar, variante: 'primario', onClick: () => { p.onDescargar(n.level); } })];
      acciones[0]?.setAttribute('aria-label', format(es.niveles.descargarNivel, { n: n.level }));
    } else {
      const desactualizado = n.estado === 'desactualizado';
      estado = h('span', { class: 'mz-nivel__estado' }, desactualizado ? es.niveles.desactualizado : es.niveles.descargado);
      const borrar = boton({ texto: es.niveles.borrar, variante: 'secundario', onClick: () => { p.onBorrar(n.level); } });
      borrar.setAttribute('aria-label', format(es.niveles.borrarNivel, { n: n.level }));
      acciones = [borrar];
      if (desactualizado) {
        const actualizar = boton({ texto: es.niveles.actualizar, variante: 'primario', onClick: () => { p.onDescargar(n.level); } });
        actualizar.setAttribute('aria-label', format(es.niveles.actualizarNivel, { n: n.level }));
        acciones.unshift(actualizar);
      }
    }
    return h(
      'li',
      { class: 'mz-nivel', 'data-nivel': String(n.level) },
      h(
        'div',
        { class: 'mz-nivel__datos' },
        h('span', { class: 'mz-nivel__nombre mz-t-etiqueta' }, nombre),
        h('span', { class: 'mz-nivel__detalle' }, format(es.niveles.detalle, { palabras: n.palabras, mb: tamanoEnMegas(n.bytes) })),
        estado,
      ),
      acciones.length === 0 ? null : h('div', { class: 'mz-nivel__acciones' }, ...acciones),
    );
  });
  const card = tarjeta(
    { rotulo: es.niveles.titulo },
    p.niveles.some((n) => n.estado !== 'incluido') ? h('p', { class: 'mz-t-cuerpo mz-nivel__intro' }, es.niveles.intro) : null,
    h('ul', { class: 'mz-niveles' }, ...filas),
  );
  card.setAttribute('role', 'group');
  card.setAttribute('aria-label', es.niveles.titulo);
  return card;
}
