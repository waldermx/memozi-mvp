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
  if (!elegido) {
    return DEFAULT_SETTINGS;
  }
  let s = changeSetting(DEFAULT_SETTINGS, 'practiceLevels', [...new Set(eleccion.practiceLevels as HskLevel[])].sort((a, b) => a - b), nowMs);
  s = changeSetting(s, 'pace', eleccion.pace as Pace, nowMs);
  s = changeSetting(s, 'theme', eleccion.theme as Theme, nowMs);
  s = changeSetting(s, 'mode', eleccion.mode as ThemeMode, nowMs);
  return s;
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
  /** Lo elegido en la bienvenida; «Atrás» lo conserva y «Saltar» lo guarda (HU-08, Figura 2). */
  let eleccion: EleccionInicial = { practiceLevels: DEFAULT_SETTINGS.practiceLevels, pace: DEFAULT_SETTINGS.pace, theme: DEFAULT_SETTINGS.theme, mode: DEFAULT_SETTINGS.mode };
  let elegido = false;

  const guardarEleccion = (): Promise<void> => p.progress.saveSettings(ajustesDeEleccion(eleccion, elegido, p.clock.nowMs()));

  /**
   * Figura 2: «sugerir instalar la PWA y pedir almacenamiento persistente». El navegador decide si lo
   * concede; en Chromium suele concederlo a un sitio instalado o muy usado.
   */
  const mostrarInstalacion = async (): Promise<void> => {
    const pintar = (persistente: boolean | null): void => {
      p.pantalla.mostrar(
        instalacionView({
          puedeInstalar: p.instalacion.disponible(),
          persistente,
          onInstalar: () => {
            p.instalacion.instalar();
            pintar(persistente);
          },
          onInicio: () => { void p.alInicio(); },
        }),
        null,
        () => { void p.alInicio(); },
      );
    };
    pintar(null);
    pintar(await p.pedirPersistencia());
  };

  /** Figura 2: después de las tres pantallas, la práctica guiada con 一 y la sugerencia de instalar. */
  const empezar = async (): Promise<void> => {
    await guardarEleccion();
    await p.apariencia.aplicarGuardados();
    await p.correrSesion(startSession([{ wordId: GUIDED_WORD, kind: 'new' }]), mostrarInstalacion);
  };

  /** I-2 del autor: con un respaldo válido se entra directo al inicio; si no, se avisa y se sigue aquí. */
  const importar = async (texto: string): Promise<void> => {
    const resultado = await p.respaldo.importar(texto);
    if (!resultado.ok) {
      p.mensajes.mostrar(ERRORES_RESPALDO[resultado.error], { aviso: true });
      return;
    }
    await p.alInicio();
    p.mensajes.mostrar(format(es.respaldo.importado, { n: resultado.added }), { duracionMs: MENSAJE_MS });
  };

  const mostrar = (paso: 1 | 2 | 3): void => {
    p.raiz.dataset['vista'] = 'app';
    const { view, modelo } = bienvenidaView({
      paso,
      eleccion,
      porDia: POR_DIA,
      onElegir: (campo, valor) => {
        eleccion = { ...eleccion, [campo]: valor };
        elegido = true;
        if (campo === 'theme' || campo === 'mode') {
          // El tema se ve al elegirlo, antes de guardarlo.
          p.apariencia.previsualizar(eleccion.theme as Theme, eleccion.mode as ThemeMode);
        }
      },
      onSiguiente: () => { if (paso === 3) { void empezar(); } else { mostrar(paso === 1 ? 2 : 3); } },
      onAtras: () => { mostrar(paso === 3 ? 2 : 1); },
      onSaltar: () => { void guardarEleccion().then(p.alInicio); },
      importar: p.respaldo.origenImportar(importar),
    });
    // ADR-0033: Atrás hace lo que «Atrás» de la bienvenida; desde la primera pantalla, sale de la app.
    p.atras.fijar(paso === 1 ? null : () => { mostrar(paso === 3 ? 2 : 1); });
    p.pantalla.pintar(view);
    if (modelo !== null) {
      const datos = p.characterData(CARACTER_BIENVENIDA);
      if (datos !== undefined) {
        // Penpot «Bienvenida 1 de 3» muestra 永, que no está en el paquete de HSK 1 a 3; se usa 学, fijo.
        p.montar(modelo, CARACTER_BIENVENIDA, datos);
      }
    }
  };

  return { mostrar };
}
