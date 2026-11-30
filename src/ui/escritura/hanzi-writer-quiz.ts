import HanziWriter from 'hanzi-writer';
import type { CharacterStrokes } from '../../application/ports';
import { applyAttempt, attemptResult, hintVisible, HINT_AFTER_MISTAKES, isComplete, startAttempt, type AttemptEvent, type CharacterAttempt } from '../../domain/character-attempt';
import type { HelpStage } from '../../domain/help-stage';
import { cuadricula, type Grid } from './dibujo';

/**
 * Lienzo con Hanzi Writer (ADR-0002): único archivo que conoce la librería de trazos.
 * Espec. §4.2, Figura 6: el lienzo es parte de la interfaz, no un adaptador de salida.
 * Cada etapa de aprendizaje (Figura 3) es una configuración de la misma librería; las reglas
 * de errores, pistas y deshacer viven en el dominio (character-attempt, ADR-0021).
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
  /** Pistas: tercer error de un trazo o la animación en la etapa evaluada (ADR-0021). */
  readonly hints: number;
}

export interface QuizHandle {
  readonly done: Promise<QuizResult>;
  animateOrder(): void;
  undo(): void;
}

export interface QuizOptions {
  readonly stage: Stage;
  /** Si la etapa se califica (Tabla 6): lienzo en blanco o repaso. */
  readonly evaluated: boolean;
  readonly grid: Grid;
  readonly onChange: (attempt: CharacterAttempt, event: AttemptEvent) => void;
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
  const ghost = v('--mz-ghost', '#6B6259');
  const opacity = Number(v('--mz-ghost-opacity', '0.13'));
  return { ink: v('--mz-ink', '#2E2A26'), outline: rgba(ghost, Math.min(1, opacity * 2)), highlight: v('--mz-brand', '#A4443A') };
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
    options.onChange(attempt, event);
  };

  // Guía (Penpot «Trazos guía»): el siguiente trazo se marca en el color de marca y se repite
  // mientras se espera, porque el resaltado de Hanzi Writer se desvanece.
  let animating = false;
  const guide = (): void => {
    if (view.guideNext && !animating && !isComplete(attempt)) {
      void writer.highlightStroke(attempt.strokesDone);
    }
  };
  if (view.guideNext) {
    const timer = window.setInterval(() => {
      if (!target.isConnected || isComplete(attempt)) {
        window.clearInterval(timer);
        return;
      }
      guide();
    }, GUIDE_REPEAT_MS);
  }

  // El lienzo avisa cuándo acepta trazos (el cuestionario arranca de forma asíncrona).
  const ready = (value: boolean): void => {
    container.dataset['listo'] = String(value);
  };
  const quizFrom = (stroke: number): void => {
    ready(false);
    void writer.quiz({
      quizStartStrokeNum: stroke,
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
      apply('showOrder');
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
    undo: () => {
      if (animating || attempt.strokesDone === 0 || isComplete(attempt)) {
        return;
      }
      // ADR-0021: Hanzi Writer no tiene deshacer; se reinicia el cuestionario un trazo antes.
      apply('undo');
      writer.cancelQuiz();
      quizFrom(attempt.strokesDone);
      guide();
    },
  };
}

/** Carácter estático que reproduce el orden de sus trazos (presentación y ficha). */
export function mountAnimated(container: HTMLElement, character: string, data: CharacterStrokes, grid: Grid = 'tian'): () => void {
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
  return () => {
    void writer.animateCharacter();
  };
}

export type { AttemptEvent, CharacterAttempt };
export { hintVisible };
