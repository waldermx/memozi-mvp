import type { HelpStage } from '../../domain/help-stage';
import HanziWriter from 'hanzi-writer';
import type { CharacterStrokes } from '../../application/ports';

/**
 * Lienzo con Hanzi Writer (ADR-0002): único archivo que conoce la librería de trazos.
 * Espec. §4.2, Figura 6: el lienzo es parte de la interfaz, no un adaptador de salida.
 * Cada etapa de aprendizaje (Figura 3) es una configuración de la misma librería.
 */

/** Las etapas del lienzo son las etapas de ayuda del dominio (RF-04). */
export type Stage = HelpStage;

const STAGE_VIEW: Readonly<Record<Stage, { showCharacter: boolean; showOutline: boolean }>> = {
  guia: { showCharacter: true, showOutline: true },
  contorno: { showCharacter: false, showOutline: true },
  lienzo: { showCharacter: false, showOutline: false },
};

/**
 * HU-14 y RNF-02: marca de rendimiento en el instante en que Hanzi Writer decide el resultado
 * del trazo. La prueba de latencia la mide desde el pointerup; no sale del dispositivo (RNF-05).
 */
export const STROKE_RESULT_MARK = 'memozi:resultado-trazo';

function markStrokeResult(): void {
  performance.mark(STROKE_RESULT_MARK);
}

/** Pistas tras tres errores en el mismo trazo (HU-02). */
export const HINT_AFTER_MISTAKES = 3;

export interface QuizResult {
  /** Trazos equivocados en el carácter. */
  readonly mistakes: number;
  /** Trazos en los que se mostró la pista. */
  readonly hints: number;
}

export interface QuizHandle {
  readonly done: Promise<QuizResult>;
  animateOrder(): void;
}

export interface QuizHooks {
  readonly onMistake: () => void;
}

/** Monta un carácter en el contenedor y empieza el cuestionario de trazos. */
export function startQuiz(container: HTMLElement, character: string, data: CharacterStrokes, stage: Stage, hooks: QuizHooks): QuizHandle {
  container.replaceChildren();
  const view = STAGE_VIEW[stage];
  const writer = HanziWriter.create(container, character, {
    width: 260,
    height: 260,
    padding: 12,
    showCharacter: view.showCharacter,
    showOutline: view.showOutline,
    strokeColor: '#1f2937',
    outlineColor: '#cbd5e1',
    highlightColor: '#f59e0b',
    charDataLoader: (_char, onLoad) => {
      onLoad({ strokes: data.strokes, medians: data.medians });
    },
  });

  let hints = 0;
  const done = new Promise<QuizResult>((resolve) => {
    void writer.quiz({
      showHintAfterMisses: HINT_AFTER_MISTAKES,
      highlightOnComplete: true,
      onCorrectStroke: markStrokeResult,
      onMistake: (info) => {
        markStrokeResult();
        if (info.mistakesOnStroke === HINT_AFTER_MISTAKES) {
          hints += 1;
        }
        hooks.onMistake();
      },
      onComplete: (summary) => {
        resolve({ mistakes: summary.totalMistakes, hints });
      },
    });
  });

  return {
    done,
    animateOrder: () => {
      void writer.animateCharacter();
    },
  };
}

/** Muestra un carácter estático y devuelve la función que reproduce el orden de sus trazos. */
export function mountAnimated(container: HTMLElement, character: string, data: CharacterStrokes): () => void {
  container.replaceChildren();
  const writer = HanziWriter.create(container, character, {
    width: 160,
    height: 160,
    padding: 8,
    showCharacter: true,
    showOutline: true,
    strokeColor: '#1f2937',
    outlineColor: '#cbd5e1',
    charDataLoader: (_char, onLoad) => {
      onLoad({ strokes: data.strokes, medians: data.medians });
    },
  });
  return () => {
    void writer.animateCharacter();
  };
}
