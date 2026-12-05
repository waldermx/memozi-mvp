/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import type { ProgressRepository } from '../../application/ports';
import { DEFAULT_SETTINGS, themeAttribute, type Settings, type Theme, type ThemeMode } from '../../domain/settings';

/**
 * Apariencia guardada (H-13 y ADR-0052): tema, modo, tamaño del texto y movimiento, aplicados como
 * atributos de `<html>` (ADR-0020 y ADR-0028).
 */

/** Preferencia de color del sistema: `matches` es «oscuro». */
export interface PreferenciaOscura {
  readonly matches: boolean;
  addEventListener(tipo: 'change', oyente: () => void): void;
}

export interface Apariencia {
  /** Lee los ajustes guardados (o los predeterminados) y los aplica. */
  aplicarGuardados(): Promise<Settings>;
  /** HU-08: el tema elegido en la bienvenida se ve antes de guardarlo. */
  previsualizar(theme: Theme, mode: ThemeMode): void;
}

/** ADR-0020 y ADR-0028: el tema y el modo van en data-theme; el tamaño y el movimiento, aparte. */
export function aplicarApariencia(raiz: HTMLElement, settings: Pick<Settings, 'theme' | 'mode' | 'textSize' | 'reduceMotion'>, oscuroDelSistema: boolean): void {
  throw new Error('Not implemented');
}

export function crearApariencia(p: { progress: Pick<ProgressRepository, 'getSettings'>; raiz: HTMLElement; oscuro: PreferenciaOscura }): Apariencia {
  throw new Error('Not implemented');
}
