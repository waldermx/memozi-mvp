import { prepareSession, recordWordOutcome, type StudyDeps } from '../application/study';
import { exportBackup, importBackup } from '../application/backup-use-cases';
import { closeSession } from '../application/session-use-cases';
import { stagesFrom, startingStage, type HelpStage } from '../domain/help-stage';
import type { CharacterStrokes, ContentCatalog, ContentWord, ProgressRepository, StrokeSource } from '../application/ports';
import { overviewOf } from '../domain/progress-overview';
import { completeItem, currentItem, startSession, summarizeSession, type StudySession } from '../domain/session';
import type { QueueItem } from '../domain/queue';
import { changeSetting, DEFAULT_SETTINGS, type Pace, type Settings } from '../domain/settings';
import { mountAnimated, startQuiz, type QuizResult, type Stage } from './escritura/hanzi-writer-quiz';
import { matchesQuery } from '../domain/search';
import { localDayKey } from '../domain/calendar';
import { wordOutcome, type CharacterResult, type WordOutcome } from '../domain/word-outcome';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { h } from './dom';
import { avancesView, ajustesView, bienvenidaView, cuentaView, dictionaryView, fichaView, homeView, navBar, respaldoView, sessionView, summaryView, type Tab } from './views';

/**
 * Controlador de la interfaz: dirige las pantallas, la sesión de estudio y el primer uso.
 * Recibe sus dependencias ya construidas (composición en src/main.ts).
 */

export interface AppDeps extends StudyDeps {
  readonly progress: ProgressRepository;
  readonly catalog: ContentCatalog;
  readonly characterData: StrokeSource;
}

const DAY_MS = 86_400_000;
const BACKUP_REMINDER_DAYS = 14;
const GUIDED_WORD = '一';

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

function formatDate(ms: number | null): string | null {
  return ms === null ? null : dateFormat.format(new Date(ms));
}


const ETAPAS: Readonly<Record<Stage, string>> = {
  guia: es.sesion.etapaGuia,
  contorno: es.sesion.etapaContorno,
  lienzo: es.sesion.etapaLienzo,
};

const ERRORES_RESPALDO = {
  'formato-invalido': es.respaldo.errorFormato,
  'version-no-soportada': es.respaldo.errorVersion,
  'repaso-invalido': es.respaldo.errorRepaso,
} as const;

interface WordResult {
  readonly result: WordOutcome;
  readonly durationMs: number;
}

export function startApp(root: HTMLElement, deps: AppDeps): void {
  const wordsById = new Map<string, ContentWord>(deps.catalog.words().map((w) => [w.id, w]));
  // Tabla 14: el día de los avances y del nombre del respaldo es el del reloj local.
  const dayKey = (ms: number): string => localDayKey(ms, (at) => deps.clock.utcOffsetMinutes(at));

  /** Pinta una pantalla con la barra inferior (Figura 1). */
  function screen(content: HTMLElement, tab: Tab | null): void {
    const nodes: HTMLElement[] = [content];
    if (tab !== null) {
      nodes.push(
        navBar(tab, {
          inicio: () => { void showInicio(); },
          diccionario: () => { showDiccionario(); },
          avances: () => { void showAvances(); },
          cuenta: () => { showCuenta(); },
        }),
      );
    }
    root.replaceChildren(...nodes);
  }

  async function applyStoredSettings(): Promise<Settings> {
    const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
    document.documentElement.dataset['tema'] = settings.theme;
    document.documentElement.dataset['tamano'] = settings.textSize;
    return settings;
  }

  async function showInicio(): Promise<void> {
    const stored = await deps.progress.getSettings();
    const reviews = await deps.progress.listReviews();
    if (stored === undefined && reviews.length === 0) {
      showBienvenida(1);
      return;
    }
    await applyStoredSettings();
    const { session, nextDueMs } = await prepareSession(deps);
    const pendientes = session.queue.filter((i) => i.kind === 'review').length;
    const nuevas = session.queue.filter((i) => i.kind === 'new').length;
    screen(
      homeView({
        pendientes,
        nuevas,
        proximoRepaso: formatDate(nextDueMs),
        puedeEmpezar: session.queue.length > 0,
        onEmpezar: () => { void runSession(session); },
        onLecciones: () => { showDiccionario(); },
      }),
      'inicio',
    );
  }

  function showDiccionario(): void {
    const byLesson = new Map<number, ContentWord[]>();
    for (const w of wordsById.values()) {
      const list = byLesson.get(w.lesson) ?? [];
      list.push(w);
      byLesson.set(w.lesson, list);
    }
    const lessons = [...byLesson.entries()]
      .sort(([a], [b]) => a - b)
      .map(([number, words]) => ({ number, words: words.map((w) => ({ id: w.id, simplified: w.simplified, pinyin: w.pinyin, definition: w.definition })) }));
    screen(
      dictionaryView({
        lessons,
        resultadosDe: (query) => resultadosDe(query),
        onAbrir: (id) => { showFicha(id); },
      }),
      'diccionario',
    );
  }

  /** Resultados de búsqueda: coincidencias o un mensaje sin resultados (HU-10). */
  function resultadosDe(query: string): HTMLElement[] {
    if (query.trim() === '') {
      return [];
    }
    const hits = [...wordsById.values()].filter((w) => matchesQuery(w, query));
    if (hits.length === 0) {
      return [h('p', { role: 'status' }, es.diccionario.sinResultados)];
    }
    return [
      h(
        'ul',
        { class: 'palabras' },
        ...hits.map((w) =>
          h('li', {}, h('button', { type: 'button', class: 'enlace-palabra', onclick: () => { showFicha(w.id); } }, h('span', { class: 'forma' }, w.simplified), ' ', h('span', { class: 'pinyin' }, w.pinyin), ' — ', w.definition)),
        ),
      ),
    ];
  }

  /** Ficha de una palabra con la animación del orden de sus trazos. Practicar no registra repasos. */
  function showFicha(id: string): void {
    const word = wordsById.get(id);
    if (word === undefined) {
      throw new Error(format(es.errores.palabraInexistente, { id }));
    }
    const canvases = word.characters.map(() => h('div', { class: 'trazo-ficha-caracter' }));
    const piezas = word.characters.map((character, i) => {
      const data = deps.characterData(character);
      const canvas = canvases[i];
      if (data === undefined || canvas === undefined) {
        throw new Error(format(es.errores.sinTrazos, { caracter: character }));
      }
      return { canvas, data, character };
    });
    screen(
      fichaView({
        simplificado: word.simplified,
        pinyin: word.pinyin,
        significado: word.definition,
        canvases,
        onVerOrden: () => { for (const animar of animaciones) { animar(); } },
        onPracticar: () => { void practicar(word); },
        onVolver: () => { showDiccionario(); },
      }),
      'diccionario',
    );
    const animaciones = piezas.map((p) => mountAnimated(p.canvas, p.character, p.data));
  }

  async function practicar(word: ContentWord): Promise<void> {
    await runWord(word, { wordId: word.id, kind: 'review' }, ['lienzo'], '');
    showFicha(word.id);
  }

  async function showAvances(): Promise<void> {
    const overview = overviewOf({
      words: [...wordsById.keys()],
      cards: await deps.progress.listCards(),
      reviews: await deps.progress.listReviews(),
      nowMs: deps.clock.nowMs(),
      utcOffset: (at) => deps.clock.utcOffsetMinutes(at),
    });
    screen(avancesView(overview), 'avances');
  }

  function showCuenta(): void {
    screen(
      cuentaView({
        onAjustes: () => { void showAjustes(); },
        onRespaldo: () => { void showRespaldo(); },
      }),
      'cuenta',
    );
  }

  async function showAjustes(): Promise<void> {
    const settings = await applyStoredSettings();
    const estado = (texto: string): void => {
      const el = root.querySelector('.estado');
      if (el !== null) {
        el.textContent = texto;
      }
    };
    const onCambio = (campo: 'ritmo' | 'tema' | 'mano' | 'tamano', valor: string): void => {
      void (async () => {
        const actual = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
        const now = deps.clock.nowMs();
        // Tabla 9: cada cambio lleva la fecha de su campo.
        const next =
          campo === 'ritmo' ? changeSetting(actual, 'pace', valor as Pace, now)
          : campo === 'tema' ? changeSetting(actual, 'theme', valor as Settings['theme'], now)
          : campo === 'mano' ? changeSetting(actual, 'dominantHand', valor as Settings['dominantHand'], now)
          : changeSetting(actual, 'textSize', valor as Settings['textSize'], now);
        await deps.progress.saveSettings(next);
        await applyStoredSettings();
        estado(es.ajustes.guardado);
      })();
    };
    screen(
      ajustesView({ ritmo: settings.pace, tema: settings.theme, mano: settings.dominantHand, tamano: settings.textSize, onCambio }),
      'cuenta',
    );
  }

  async function showRespaldo(mensaje: string | null = null): Promise<void> {
    const ultimo = Number((await deps.progress.getMeta('lastBackupMs')) ?? '0');
    const reviews = await deps.progress.listReviews();
    const antiguo = reviews.length > 0 && deps.clock.nowMs() - ultimo > BACKUP_REMINDER_DAYS * DAY_MS;
    screen(
      respaldoView({
        avisoAntiguo: antiguo,
        mensaje,
        onExportar: () => { void exportarArchivo(); },
        onImportar: (archivo) => { void importarArchivo(archivo); },
      }),
      'cuenta',
    );
  }

  async function exportarArchivo(): Promise<void> {
    const texto = await exportBackup({ progress: deps.progress, nowMs: () => deps.clock.nowMs() });
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `memozi-respaldo-${dayKey(deps.clock.nowMs())}.json`;
    enlace.click();
    URL.revokeObjectURL(url);
    await deps.progress.setMeta('lastBackupMs', String(deps.clock.nowMs()));
    await showRespaldo();
  }

  async function importarArchivo(archivo: File): Promise<void> {
    const resultado = await importBackup(deps, await archivo.text());
    if (resultado.ok) {
      await showRespaldo(format(es.respaldo.importado, { n: resultado.added }));
    } else {
      await showRespaldo(ERRORES_RESPALDO[resultado.error]);
    }
  }

  function showBienvenida(paso: 1 | 2 | 3): void {
    root.replaceChildren(
      bienvenidaView({
        paso,
        onSiguiente: () => { showBienvenida(2); },
        onOmitir: () => { void omitirBienvenida(); },
        onRitmo: (ritmo) => { void guardarYEntrar(ritmo); },
        onTerminar: () => { void practicaGuiada(); },
      }),
    );
  }

  /** Omitir el recorrido aplica los valores predeterminados y lleva al inicio (HU-08). */
  async function omitirBienvenida(): Promise<void> {
    await deps.progress.saveSettings(DEFAULT_SETTINGS);
    await showInicio();
  }

  async function guardarYEntrar(ritmo: Pace): Promise<void> {
    await deps.progress.saveSettings(changeSetting(DEFAULT_SETTINGS, 'pace', ritmo, deps.clock.nowMs()));
    showBienvenida(3);
  }

  async function practicaGuiada(): Promise<void> {
    await runSession(startSession([{ wordId: GUIDED_WORD, kind: 'new' }]));
  }

  /** Recorre la cola: cada palabra pasa por sus etapas y se registra al terminar (Figura 3). */
  async function runSession(initial: StudySession): Promise<void> {
    let session = startSession(initial.queue);
    const startedAtMs = deps.clock.nowMs();
    // Etapa de cada palabra según su tarjeta recién recalculada (ADR-0018).
    const stageNow = new Map<string, HelpStage>();
    while (currentItem(session) !== undefined) {
      const item = currentItem(session) as QueueItem;
      const word = wordsById.get(item.wordId);
      if (word === undefined) {
        throw new Error(format(es.errores.palabraInexistente, { id: item.wordId }));
      }
      const stages = stagesFrom(stageNow.get(word.id) ?? startingStage(item));
      const progreso = format(es.sesion.progreso, { actual: session.log.length, total: session.log.length + session.queue.length });

      const result = await runWord(word, item, stages, progreso);
      if (result === 'salir') {
        // Tabla 9 y §3.4: salir a media sesión guarda lo terminado; la palabra en curso no cuenta.
        await closeSession(deps, session, startedAtMs);
        await showInicio();
        return;
      }
      const recorded = await recordWordOutcome(deps, {
        wordId: word.id,
        outcome: result.result.outcome,
        errorsByChar: result.result.errorsByChar,
        durationMs: result.durationMs,
      });
      if (recorded.card !== undefined) {
        stageNow.set(word.id, recorded.card.helpStage);
      }
      session = completeItem(session, recorded.grade ?? 'good');
    }
    await closeSession(deps, session, startedAtMs);
    const after = await prepareSession(deps);
    const summary = summarizeSession(session, after.nextDueMs);
    screen(
      summaryView({
        reviewed: summary.reviewed,
        newWords: summary.newWords,
        firstTryCorrect: summary.firstTryCorrect,
        nextDueText: formatDate(summary.nextDueMs),
        onVolver: () => { void showInicio(); },
      }),
      null,
    );
  }

  /** Muestra la palabra en sus etapas. Devuelve el resultado de la etapa de lienzo, o «salir». */
  async function runWord(word: ContentWord, item: QueueItem, stages: readonly Stage[], progreso: string): Promise<WordResult | 'salir'> {
    const started = performance.now();
    // Tabla 6: solo cuenta la etapa evaluada (la última); Tabla 8: la palabra se califica al
    // terminar su último carácter.
    const evaluated: CharacterResult[] = [];
    const finalStage = stages[stages.length - 1];

    for (const stage of stages) {
      for (const [index, character] of word.characters.entries()) {
        const data = deps.characterData(character);
        if (data === undefined) {
          throw new Error(format(es.errores.sinTrazos, { caracter: character }));
        }
        const step = await quizStep({ word, item, stage, character, data, index, progreso });
        if (step === 'salir') {
          return 'salir';
        }
        if (stage === finalStage) {
          evaluated.push(step);
        }
      }
    }
    return { result: wordOutcome(item.kind, word.characters, evaluated), durationMs: Math.round(performance.now() - started) };
  }

  function quizStep(p: {
    word: ContentWord;
    item: QueueItem;
    stage: Stage;
    character: string;
    data: CharacterStrokes;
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

  void showInicio();
}
