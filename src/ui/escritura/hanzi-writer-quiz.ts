import HanziWriter from 'hanzi-writer';
import type { CharacterStrokes } from '../../application/ports';
import { applyAttempt, attemptResult, HINT_AFTER_MISTAKES, isComplete, startAttempt, type AttemptEvent, type CharacterAttempt } from '../../domain/character-attempt';
import type { HelpStage } from '../../domain/help-stage';
import type { Animacion } from './cadena';
import { cuadricula, type Grid } from './dibujo';
import { COLORES_RESPALDO } from '../tema/colores-respaldo';

/**
 * Lienzo con Hanzi Writer (ADR-0002): único archivo que conoce la librería de trazos.
 * Espec. §4.2, Figura 6: el lienzo es parte de la interfaz, no un adaptador de salida.
 * Cada etapa de aprendizaje (Figura 3) es una configuración de la misma librería; las reglas
 * de errores, pistas y diccionario viven en el dominio (character-attempt, ADR-0023 y ADR-0025).
 */

/** Las etapas del lienzo son las etapas de ayuda del dominio (RF-04). */
export type Stage = HelpStage;

const STAGE_VIEW: Readonly<Record<Stage, { showOutline: boolean; guideNext: boolean }>> = {
  guia: { showOutline: true, guideNext: true },
  contorno: { showOutline: true, guideNext: false },
  lienzo: { showOutline: false, guideNext: false },
};

/**
 * HU-14 y RNF-02: marca de rendimiento en el instante en que Hanzi Writer decide el resultado
 * del trazo. La prueba de latencia la mide desde el pointerup; no sale del dispositivo (RNF-05).
 */
export const STROKE_RESULT_MARK = 'memozi:resultado-trazo';

/** Cada cuánto se repite el resaltado del siguiente trazo en la etapa de guía. */
const GUIDE_REPEAT_MS = 1800;

function markStrokeResult(): void {
  performance.mark(STROKE_RESULT_MARK);
}

export interface QuizResult {
  /** Trazos equivocados en el carácter. */
  readonly mistakes: number;
  /** Pistas en la etapa evaluada: tercer error de un trazo o pedida (ADR-0025). */
  readonly hints: number;
  /** ADR-0023, regla 4: se abrió el diccionario en la etapa evaluada. */
  readonly dictionaryOpened: boolean;
  /** ADR-0044: se pulsó «No me lo sé». */
  readonly gaveUp?: boolean;
}

export interface QuizHandle {
  readonly done: Promise<QuizResult>;
  /** Pedido n.º 5: animación del orden, solo en la guía y el contorno (ADR-0025). */
  animateOrder(): void;
  /** ADR-0025: marca el siguiente trazo. */
  hint(): void;
  /** ADR-0023: el estudiante abrió el diccionario; el lienzo queda en el mismo trazo. */
  dictionary(): void;
  /** ADR-0044: «No me lo sé»: termina el carácter sin escribirlo y lo muestra completo. */
  giveUp(): void;
}

export interface QuizOptions {
  readonly stage: Stage;
  /** Si la etapa se califica (Tabla 6): lienzo en blanco o repaso. */
  readonly evaluated: boolean;
  readonly grid: Grid;
  readonly onChange?: (attempt: CharacterAttempt, event: AttemptEvent) => void;
}

interface ThemeColors {
  readonly ink: string;
  readonly outline: string;
  readonly highlight: string;
}

/** ADR-0020: Hanzi Writer necesita colores literales; se leen del tema activo al montar. */
function themeColors(el: HTMLElement): ThemeColors {
  const style = getComputedStyle(el);
  const v = (name: string, fallback: string): string => style.getPropertyValue(name).trim() || fallback;
  // H-24: el respaldo sale del generador de tokens, no de valores escritos a mano.
  const ghost = v('--mz-ghost', COLORES_RESPALDO.ghost);
  const opacity = Number(v('--mz-ghost-opacity', COLORES_RESPALDO.ghostOpacity));
  return { ink: v('--mz-ink', COLORES_RESPALDO.ink), outline: rgba(ghost, Math.min(1, opacity * 2)), highlight: v('--mz-brand', COLORES_RESPALDO.brand) };
}

function rgba(hex: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})/i.exec(hex);
  if (!m?.[1]) {
    return hex;
  }
  const n = parseInt(m[1], 16);
  return `rgba(${String((n >> 16) & 255)}, ${String((n >> 8) & 255)}, ${String(n & 255)}, ${String(alpha)})`;
}

function sizeOf(container: HTMLElement): number {
  const width = container.clientWidth;
  return width > 0 ? Math.min(width, 350) : 300;
}

/** Monta un carácter en el contenedor del lienzo y empieza el cuestionario de trazos. */
export function startQuiz(container: HTMLElement, character: string, data: CharacterStrokes, options: QuizOptions): QuizHandle {
  const target = document.createElement('div');
  target.className = 'mz-lienzo__escritura';
  container.replaceChildren(cuadricula(options.grid), target);
  const view = STAGE_VIEW[options.stage];
  const colors = themeColors(container);
  const size = sizeOf(container);
  const writer = HanziWriter.create(target, character, {
    width: size,
    height: size,
    padding: Math.round(size * 0.06),
    showCharacter: false,
    showOutline: view.showOutline,
    strokeColor: colors.ink,
    drawingColor: colors.ink,
    outlineColor: colors.outline,
    highlightColor: colors.highlight,
    drawingWidth: Math.max(12, Math.round(size / 18)),
    charDataLoader: (_char, onLoad) => {
      onLoad({ strokes: data.strokes, medians: data.medians });
    },
  });

  let attempt = startAttempt(data.strokes.length, options.evaluated);
  let finish: (r: QuizResult) => void = () => undefined;
  const done = new Promise<QuizResult>((resolve) => {
    finish = resolve;
  });

  const apply = (event: AttemptEvent): void => {
    attempt = applyAttempt(attempt, event);
    options.onChange?.(attempt, event);
  };

  // Guía (Penpot «Trazos guía»): el siguiente trazo se marca en el color de marca y se repite
  // mientras se espera, porque el resaltado de Hanzi Writer se desvanece.
  // ADR-0025: la pista pedida se repite igual hasta el siguiente acierto, para que no pase de largo.
  let animating = false;
  const guide = (): void => {
    if ((view.guideNext || attempt.hintRequested) && !animating && !isComplete(attempt)) {
      void writer.highlightStroke(attempt.strokesDone);
    }
  };
  const timer = window.setInterval(() => {
    if (!target.isConnected || isComplete(attempt)) {
      window.clearInterval(timer);
      return;
    }
    guide();
  }, GUIDE_REPEAT_MS);

  // El lienzo avisa cuándo acepta trazos (el cuestionario arranca de forma asíncrona).
  const ready = (value: boolean): void => {
    container.dataset['listo'] = String(value);
  };
  const quizFrom = (stroke: number): void => {
    ready(false);
    void writer.quiz({
      quizStartStrokeNum: stroke,
      leniency: 1.15,
      showHintAfterMisses: HINT_AFTER_MISTAKES,
      highlightOnComplete: true,
      onCorrectStroke: () => {
        markStrokeResult();
        apply('correct');
        guide();
      },
      onMistake: () => {
        markStrokeResult();
        apply('mistake');
      },
      onComplete: () => {
        if (isComplete(attempt)) {
          ready(false);
          finish(attemptResult(attempt));
        }
      },
    }).then(() => {
      if (!animating && !isComplete(attempt)) {
        ready(true);
      }
    });
  };
  quizFrom(0);
  guide();

  return {
    done,
    animateOrder: () => {
      if (animating || isComplete(attempt)) {
        return;
      }
      animating = true;
      ready(false);
      container.dataset['animando'] = 'true';
      writer.cancelQuiz();
      void writer.animateCharacter({
        onComplete: () => {
          animating = false;
          container.dataset['animando'] = 'false';
          void writer.hideCharacter();
          quizFrom(attempt.strokesDone);
        },
      });
    },
    hint: () => {
      if (animating || isComplete(attempt)) {
        return;
      }
      apply('hint');
      guide();
    },
    dictionary: () => {
      apply('dictionary');
    },
    giveUp: () => {
      if (isComplete(attempt)) {
        return;
      }
      window.clearInterval(timer);
      animating = false;
      ready(false);
      writer.cancelQuiz();
      void writer.showCharacter();
      finish({ ...attemptResult(attempt), gaveUp: true });
    },
  };
}

/**
 * Carácter estático que reproduce el orden de sus trazos (presentación y ficha). Devuelve la
 * animación para encadenarla con la de los otros caracteres de la palabra (pedido n.º 1).
 */
export function mountAnimated(container: HTMLElement, character: string, data: CharacterStrokes, grid: Grid = 'tian'): Animacion {
  const target = document.createElement('div');
  target.className = 'mz-lienzo__escritura';
  container.replaceChildren(cuadricula(grid), target);
  const colors = themeColors(container);
  const size = sizeOf(container);
  const writer = HanziWriter.create(target, character, {
    width: size,
    height: size,
    padding: Math.round(size * 0.08),
    showCharacter: true,
    showOutline: true,
    strokeColor: colors.ink,
    outlineColor: colors.outline,
    highlightColor: colors.highlight,
    charDataLoader: (_char, onLoad) => {
      onLoad({ strokes: data.strokes, medians: data.medians });
    },
  });
  return {
    // Pedido del autor (sprint 5): todos los caracteres se despintan antes de dibujar el primero.
    ocultar: () => {
      container.dataset['oculto'] = 'true';
      void writer.hideCharacter();
    },
    animar: (listo) => {
      container.dataset['oculto'] = 'false';
      container.dataset['animando'] = 'true';
      void writer.animateCharacter({
        onComplete: () => {
          container.dataset['animando'] = 'false';
          listo();
        },
      });
    },
  };
}

export type { AttemptEvent, CharacterAttempt };
