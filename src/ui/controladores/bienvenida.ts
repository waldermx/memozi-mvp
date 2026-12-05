/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import type { ProgressRepository, StrokeSource } from '../../application/ports';
import { startSession, type StudySession } from '../../domain/session';
import { changeSetting, DEFAULT_SETTINGS, newWordsPerDay, type HskLevel, type Pace, type Settings, type Theme, type ThemeMode } from '../../domain/settings';
import { format } from '../../i18n/format';
import { es } from '../../i18n/es';
import type { Atras } from '../atras';
import type { Instalacion } from '../instalacion';
import type { Mensajes } from '../mensajes';
import { bienvenidaView, instalacionView, type EleccionInicial } from '../views';
import type { Apariencia } from './apariencia';
import type { MontarAnimado } from './dialogos';
import type { Pantalla } from './navegacion';
import { MENSAJE_MS, ERRORES_RESPALDO, type Respaldo } from './respaldo';

/**
 * Primer uso (H-13 y ADR-0052): Penpot «Bienvenida 1 a 3», la práctica guiada y la sugerencia de
 * instalar (HU-08, Figura 2).
 */

const GUIDED_WORD = '一';
/** Penpot «Bienvenida 1 de 3» anima 永, que no está en el paquete; 学 («estudiar») es de HSK 1. */
export const CARACTER_BIENVENIDA = '学';

/** HU-08 y ADR-0028: palabras nuevas por día de cada ritmo (5, 10 y 15). */
const POR_DIA = { relajado: newWordsPerDay('relajado'), estandar: newWordsPerDay('estandar'), intensivo: newWordsPerDay('intensivo') };

/**
 * HU-08: omitir aplica los valores predeterminados (Pressman, 2010, p. 315); lo que ya se eligió en la
 * bienvenida se guarda con su fecha (Tabla 9). ADR-0042: los niveles, sin repetir y en orden; puede
 * quedar vacío.
 */
export function ajustesDeEleccion(eleccion: EleccionInicial, elegido: boolean, nowMs: number): Settings {
  throw new Error('Not implemented');
}

export interface Bienvenida {
  /** Penpot «Bienvenida 1 a 3»: tres pantallas antes de la práctica guiada (HU-08). */
  mostrar(paso: 1 | 2 | 3): void;
}

export function crearBienvenida(p: {
  readonly progress: Pick<ProgressRepository, 'saveSettings'>;
  readonly clock: { nowMs(): number };
  readonly raiz: HTMLElement;
  readonly atras: Pick<Atras, 'fijar'>;
  readonly pantalla: Pantalla;
  readonly apariencia: Apariencia;
  readonly characterData: StrokeSource;
  readonly montar: MontarAnimado;
  readonly respaldo: Pick<Respaldo, 'origenImportar' | 'importar'>;
  readonly mensajes: Pick<Mensajes, 'mostrar'>;
  readonly instalacion: Instalacion;
  /** Figura 2: el navegador decide si concede el almacenamiento persistente; `null` si no lo ofrece. */
  readonly pedirPersistencia: () => Promise<boolean | null>;
  readonly correrSesion: (session: StudySession, alTerminar: () => Promise<void>) => Promise<void>;
  readonly alInicio: () => Promise<void>;
}): Bienvenida {
  throw new Error('Not implemented');
}
