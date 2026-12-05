/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
import type { ContentWord, ProgressRepository } from '../../application/ports';
import { closeSession } from '../../application/session-use-cases';
import { markKnownWord, prepareSession, recordStageReached, recordWordOutcome, type StudyDeps } from '../../application/study';
import { canvasTools } from '../../domain/canvas-tools';
import { gradeFromTrace, type Grade } from '../../domain/grading';
import { nextStage, type HelpStage } from '../../domain/help-stage';
import { pendingRetries } from '../../domain/queue';
import { advanceStage, completeItem, currentItem, remainingWords, repeatStage, sessionProgress, skipItem, startSession, summarizeSession, type SessionItem, type StudySession } from '../../domain/session';
import { nextReviewOf, wordsContaining } from '../../domain/word-status';
import { wordOutcome, type CharacterResult, type WordOutcome } from '../../domain/word-outcome';
import { es } from '../../i18n/es';
import { format } from '../../i18n/format';
import type { Atras } from '../atras';
import { dialogo } from '../componentes';
import { fichaSesionView, proximoTexto } from '../diccionario';
import { encadenar } from '../escritura/cadena';
import type { QuizHandle, QuizOptions, QuizResult, Stage } from '../escritura/hanzi-writer-quiz';
import type { Mensajes } from '../mensajes';
import { etiquetaEtapa, palabraCompleta, presentacionView, trazoView, type Pasos, type Progreso, type TrazoView } from '../sesion';
import { summaryView } from '../views';
import type { AudioDePalabra, IndicePalabras, Pieza } from './contexto';
import { abrirDialogo, type Confirmacion, type MontarAnimado } from './dialogos';
import type { Pantalla } from './navegacion';

/**
 * Sesión de estudio (H-13 y ADR-0052): recorre la cola por turnos (Figura 3, ADR-0024), con la
 * presentación de la palabra nueva (ADR-0021), el lienzo de cada carácter y el cierre de la palabra.
 */

/** ADR-0021: el indicador de una palabra nueva marca presentación, guía, contorno y lienzo. */
const PASOS_APRENDIZAJE = 4;
const PASO_DE_ETAPA: Readonly<Record<HelpStage, number>> = { guia: 2, contorno: 3, lienzo: 4 };

/**
 * Pedido n.º 9: entre caracteres, la sesión sigue sola después de la animación del carácter
 * terminado. Al terminar la palabra espera «Continuar» (decisión del autor; WCAG 2.2.1).
 */
export const PAUSA_CARACTER_MS = 1500;

/** El lienzo de Hanzi Writer (en producción, `startQuiz`); las pruebas lo sustituyen. */
export type IniciarQuiz = (container: HTMLElement, character: string, data: Pieza['data'], options: QuizOptions) => QuizHandle;

interface WordResult {
  readonly result: WordOutcome;
  readonly durationMs: number;
  /** La pantalla del último carácter, donde se cierra la palabra (pedido n.º 9). */
  readonly pantalla: TrazoView;
  /** Revisión del ADR-0025: se confirmó «Ver trazos» en la guía o el contorno, así que la etapa se repite. */
  readonly vioTrazos: boolean;
}

function mensajeDe(grade: Grade | null): string | null {
  return grade === null ? null : es.sesion.nota[grade];
}

export interface SesionDeps {
  /** Casos de uso de estudio (preparar, registrar, cerrar la sesión). */
  readonly study: StudyDeps;
  /** ADR-0041, regla 4: se resuelve cuando están los trazos del nivel. */
  readonly trazosDe: (level: ContentWord['level']) => Promise<void>;
  readonly atras: Pick<Atras, 'fijar'>;
  readonly palabras: IndicePalabras;
  readonly piezasDe: (word: ContentWord) => Pieza[];
  readonly audio: AudioDePalabra;
  readonly mensajes: Pick<Mensajes, 'mostrar' | 'apartarDe'>;
  readonly pantalla: Pantalla;
  /** `<html>`: `data-vista="sesion"` durante la sesión; `data-movimiento` del ajuste (ADR-0028). */
  readonly raiz: HTMLElement;
  readonly montar: MontarAnimado;
  readonly iniciarQuiz: IniciarQuiz;
  readonly confirmar: (t: Confirmacion) => Promise<boolean>;
  readonly ventanaTrazos: (word: ContentWord, piezas: readonly Pieza[]) => Promise<void>;
  /** El sistema pide reducir el movimiento (`prefers-reduced-motion`). */
  readonly movimientoReducido: () => boolean;
  /** Texto del próximo repaso del resumen (ADR-0047). */
  readonly cuando: (ms: number | null) => string | null;
  /** Mide la duración de la palabra (en producción, `performance.now`). */
  readonly ahoraMs: () => number;
  readonly esperar: (ms: number) => Promise<void>;
  readonly documento: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>;
  readonly alInicio: () => Promise<void>;
}

export interface Sesion {
  /**
   * Recorre la cola por turnos (Figura 3, ADR-0024): cada turno es una palabra en una etapa. La guía
   * y el contorno devuelven la palabra unos turnos más atrás; el lienzo en blanco se califica y se
   * registra al terminar (Tabla 6, HU-05). Sin `alTerminar`, acaba en el resumen.
   */
  correr(initial: StudySession, alTerminar?: () => Promise<void>): Promise<void>;
  /** Practicar desde la ficha: un turno en el lienzo que no registra repasos (ADR-0015). */
  practicar(word: ContentWord): Promise<void>;
}

export function crearSesion(d: SesionDeps): Sesion {
  throw new Error('Not implemented');
}
