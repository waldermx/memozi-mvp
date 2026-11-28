import { prepareSession, recordWordOutcome, type StudyDeps } from '../application/study';
import type { ContentCatalog, ContentWord, ProgressRepository } from '../application/ports';
import { completeItem, currentItem, startSession, summarizeSession, type StudySession } from '../domain/session';
import type { QueueItem } from '../domain/queue';
import { startQuiz, type QuizResult, type Stage } from '../adapters/writing/hanzi-writer-quiz';
import type { CharacterData } from '../adapters/writing/character-loader';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { h } from './dom';
import { homeView, lessonsView, sessionView, summaryView } from './views';

/**
 * Controlador de la interfaz: dirige las pantallas y la sesión de estudio.
 * Recibe sus dependencias ya construidas (composición en src/main.ts).
 */

export interface AppDeps extends StudyDeps {
  readonly progress: ProgressRepository;
  readonly catalog: ContentCatalog;
  readonly characterData: (character: string) => CharacterData | undefined;
}

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

function formatDate(ms: number | null): string | null {
  return ms === null ? null : dateFormat.format(new Date(ms));
}

const ETAPAS: Readonly<Record<Stage, string>> = {
  guia: es.sesion.etapaGuia,
  contorno: es.sesion.etapaContorno,
  lienzo: es.sesion.etapaLienzo,
};

interface WordResult {
  readonly errors: number;
  readonly hints: number;
  readonly errorsByChar: Record<string, number>;
  readonly durationMs: number;
}

export function startApp(root: HTMLElement, deps: AppDeps): void {
  const wordsById = new Map<string, ContentWord>(deps.catalog.words().map((w) => [w.id, w]));

  async function showHome(): Promise<void> {
    const { session, nextDueMs } = await prepareSession(deps);
    const pendientes = session.queue.filter((i) => i.kind === 'review').length;
    const nuevas = session.queue.filter((i) => i.kind === 'new').length;
    root.replaceChildren(
      homeView({
        pendientes,
        nuevas,
        proximoRepaso: formatDate(nextDueMs),
        puedeEmpezar: session.queue.length > 0,
        onEmpezar: () => { void runSession(session); },
        onLecciones: () => { showLessons(); },
      }),
    );
  }

  function showLessons(): void {
    const byLesson = new Map<number, ContentWord[]>();
    for (const w of wordsById.values()) {
      const list = byLesson.get(w.lesson) ?? [];
      list.push(w);
      byLesson.set(w.lesson, list);
    }
    const lessons = [...byLesson.entries()]
      .sort(([a], [b]) => a - b)
      .map(([number, words]) => ({
        number,
        words: words.map((w) => ({ simplified: w.simplified, pinyin: w.pinyin, definition: w.definition })),
      }));
    root.replaceChildren(lessonsView(lessons, () => void showHome()));
  }

  /** Recorre la cola: cada palabra pasa por sus etapas y se registra al terminar (Figura 3). */
  async function runSession(initial: StudySession): Promise<void> {
    let session = startSession(initial.queue);
    const learned = new Set<string>();
    while (currentItem(session) !== undefined) {
      const item = currentItem(session) as QueueItem;
      const word = wordsById.get(item.wordId);
      if (word === undefined) {
        throw new Error(format(es.errores.palabraInexistente, { id: item.wordId }));
      }
      const stages: Stage[] = item.kind === 'new' && !learned.has(word.id) ? ['guia', 'contorno', 'lienzo'] : ['lienzo'];
      const progreso = format(es.sesion.progreso, { actual: session.log.length, total: session.log.length + session.queue.length });

      const result = await runWord(word, item, stages, progreso);
      if (result === 'salir') {
        await showHome();
        return;
      }
      if (item.kind === 'new') {
        learned.add(word.id);
      }
      const recorded = await recordWordOutcome(deps, {
        wordId: word.id,
        outcome: { kind: item.kind, completed: true, errors: result.errors, hints: result.hints },
        errorsByChar: result.errorsByChar,
        durationMs: result.durationMs,
      });
      session = completeItem(session, recorded.grade ?? 'good');
    }
    const after = await prepareSession(deps);
    const summary = summarizeSession(session, after.nextDueMs);
    root.replaceChildren(
      summaryView({
        reviewed: summary.reviewed,
        newWords: summary.newWords,
        firstTryCorrect: summary.firstTryCorrect,
        nextDueText: formatDate(summary.nextDueMs),
        onVolver: () => void showHome(),
      }),
    );
  }

  /** Muestra la palabra en sus etapas. Devuelve el resultado de la etapa de lienzo, o «salir». */
  async function runWord(word: ContentWord, item: QueueItem, stages: readonly Stage[], progreso: string): Promise<WordResult | 'salir'> {
    const started = performance.now();
    let errors = 0;
    let hints = 0;
    const errorsByChar: Record<string, number> = {};
    const finalStage = stages[stages.length - 1];

    for (const stage of stages) {
      for (const [index, character] of word.characters.entries()) {
        const data = deps.characterData(character);
        if (data === undefined) {
          throw new Error(format(es.errores.sinTrazos, { caracter: character }));
        }
        const step = await quizStep({
          word,
          item,
          stage,
          character,
          data,
          index,
          progreso,
        });
        if (step === 'salir') {
          return 'salir';
        }
        if (stage === finalStage) {
          errors += step.mistakes;
          hints += step.hints;
          errorsByChar[character] = (errorsByChar[character] ?? 0) + step.mistakes;
        }
      }
    }
    return { errors, hints, errorsByChar, durationMs: Math.round(performance.now() - started) };
  }

  function quizStep(p: {
    word: ContentWord;
    item: QueueItem;
    stage: Stage;
    character: string;
    data: CharacterData;
    index: number;
    progreso: string;
  }): Promise<QuizResult | 'salir'> {
    return new Promise((resolve) => {
      const canvas = h('div', { class: 'lienzo' });
      const animator: { animate: () => void } = { animate: () => undefined };
      const view = sessionView({
        progreso: p.progreso,
        tipo: p.item.kind,
        etapa: p.item.kind === 'new' ? ETAPAS[p.stage] : es.sesion.repaso,
        simplificado: p.item.kind === 'new' && p.stage === 'guia' ? p.word.simplified : null,
        pinyin: p.word.pinyin,
        significado: p.word.definition,
        caracterInfo: format(es.sesion.caracter, { n: p.index + 1, total: p.word.characters.length }),
        canvas,
        onVerOrden: () => { animator.animate(); },
        onSalir: () => { resolve('salir'); },
      });
      root.replaceChildren(view);
      const aviso = view.querySelector<HTMLElement>('.aviso-ambar');
      const handle = startQuiz(canvas, p.character, p.data, p.stage, {
        onMistake: () => {
          if (aviso !== null) {
            aviso.hidden = false;
          }
        },
      });
      animator.animate = () => { handle.animateOrder(); };
      void handle.done.then((r) => { resolve(r); });
    });
  }

  void showHome();
}
