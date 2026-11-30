import { prepareSession, recordWordOutcome, type StudyDeps } from '../application/study';
import { exportBackup, importBackup } from '../application/backup-use-cases';
import { closeSession } from '../application/session-use-cases';
import { stagesFrom, startingStage, type HelpStage } from '../domain/help-stage';
import { groupByLesson } from '../domain/lessons';
import type { CharacterStrokes, ContentCatalog, ContentWord, ProgressRepository, StrokeSource } from '../application/ports';
import { overviewOf } from '../domain/progress-overview';
import { completeItem, currentItem, startSession, summarizeSession, type StudySession } from '../domain/session';
import type { QueueItem } from '../domain/queue';
import { changeSetting, DEFAULT_SETTINGS, type Pace, type Settings } from '../domain/settings';
import { hintVisible, mountAnimated, startQuiz, type QuizResult, type Stage } from './escritura/hanzi-writer-quiz';
import { matchesQuery } from '../domain/search';
import { filterDictionary, nextReviewOf, wordStatusOf, wordsContaining, type WordStatus } from '../domain/word-status';
import type { CardState } from '../domain/card';
import { localDayKey } from '../domain/calendar';
import { wordOutcome, type CharacterResult, type WordOutcome } from '../domain/word-outcome';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { navegacion } from './componentes';
import { contenidoDiccionario, diccionarioView, fichaView, type Filtros } from './diccionario';
import { montarMensajes } from './mensajes';
import { etiquetaEtapa, presentacionView, trazoView, type Progreso } from './sesion';
import { avancesView, ajustesView, bienvenidaView, cuentaView, homeView, respaldoView, summaryView, type Tab } from './views';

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
/** ADR-0022: las confirmaciones se retiran solas; el aviso del lienzo dura hasta el siguiente acierto. */
const MENSAJE_MS = 6000;
const GUIDED_WORD = '一';

const dateFormat = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

function formatDate(ms: number | null): string | null {
  return ms === null ? null : dateFormat.format(new Date(ms));
}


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
  // ADR-0022: la región de mensajes se monta una sola vez, fuera de #app, que se repinta entero.
  const mensajes = montarMensajes();
  // Tabla 14: el día de los avances y del nombre del respaldo es el del reloj local.
  const dayKey = (ms: number): string => localDayKey(ms, (at) => deps.clock.utcOffsetMinutes(at));

  /** Pinta una pantalla con la barra inferior (Figura 1). */
  function screen(content: HTMLElement, tab: Tab | null): void {
    mensajes.mostrar(null);
    mensajes.apartarDe(null);
    document.documentElement.dataset['vista'] = 'app';
    const nodes: HTMLElement[] = [content];
    if (tab !== null) {
      nodes.push(
        navegacion({
          etiqueta: es.nav.principal,
          activa: tab,
          destinos: [
            { id: 'inicio', texto: es.nav.inicio, icono: 'home', onClick: () => { void showInicio(); } },
            { id: 'diccionario', texto: es.nav.diccionario, icono: 'dict', onClick: () => { void showDiccionario(); } },
            { id: 'avances', texto: es.nav.avances, icono: 'chart', onClick: () => { void showAvances(); } },
            { id: 'cuenta', texto: es.nav.cuenta, icono: 'user', onClick: () => { showCuenta(); } },
          ],
        }),
      );
    }
    root.replaceChildren(...nodes);
  }

  async function applyStoredSettings(): Promise<Settings> {
    const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
    // ADR-0020: los cuatro temas de Penpot se eligen con data-theme en <html>.
    document.documentElement.dataset['theme'] = settings.theme;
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
        onLecciones: () => { void showDiccionario(); },
      }),
      'inicio',
    );
  }

  // Penpot, Diccionario: HSK 1 elegido al entrar; los filtros se conservan al volver de la ficha.
  let filtros: Filtros = { niveles: [1], estados: [] };
  let busqueda = '';

  async function cardsById(): Promise<Map<string, CardState>> {
    return new Map((await deps.progress.listCards()).map((c) => [c.wordId, c]));
  }

  /** HU-01: lecciones por nivel con el estado de cada palabra; HU-10: búsqueda. */
  async function showDiccionario(): Promise<void> {
    const cards = await cardsById();
    const statusOf = (id: string): WordStatus => wordStatusOf(cards.get(id));
    const pintar = (): void => {
      const candidatas = busqueda.trim() === '' ? [...wordsById.values()] : [...wordsById.values()].filter((w) => matchesQuery(w, busqueda));
      const visibles = filterDictionary(candidatas, { levels: filtros.niveles, statuses: filtros.estados }, statusOf);
      // HU-01: la agrupación por nivel y lección vive en el dominio (Tabla 15, criterio 2).
      const lecciones = groupByLesson(visibles).map((g) => ({
        titulo: format(es.lecciones.leccion, { nivel: g.level, n: g.lesson }),
        palabras: g.words.map((palabra) => ({ palabra, estado: statusOf(palabra.id) })),
      }));
      resultados.replaceChildren(...contenidoDiccionario({ lecciones, busqueda, onAbrir: (id) => { void showFicha(id); } }));
    };
    const alternar = <T,>(lista: readonly T[], v: T): T[] => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);
    const repintarTodo = (): void => {
      void showDiccionario();
    };
    const { view, resultados } = diccionarioView({
      filtros,
      busqueda,
      onFiltroNivel: (n) => { filtros = { ...filtros, niveles: alternar(filtros.niveles, n) }; repintarTodo(); },
      onFiltroEstado: (e) => { filtros = { ...filtros, estados: alternar(filtros.estados, e) }; repintarTodo(); },
      onBuscar: (texto) => { busqueda = texto; pintar(); },
    });
    pintar();
    screen(view, 'diccionario');
  }

  function piezasDe(word: ContentWord): { character: string; data: CharacterStrokes }[] {
    return word.characters.map((character) => {
      const data = deps.characterData(character);
      if (data === undefined) {
        throw new Error(format(es.errores.sinTrazos, { caracter: character }));
      }
      return { character, data };
    });
  }

  /** Ficha de una palabra (HU-10). Practicar no registra repasos (ADR-0015). */
  async function showFicha(id: string): Promise<void> {
    const word = wordsById.get(id);
    if (word === undefined) {
      throw new Error(format(es.errores.palabraInexistente, { id }));
    }
    const cards = await cardsById();
    const card = cards.get(id);
    const piezas = piezasDe(word);
    const relacionadas = word.characters.length === 1 ? wordsContaining([...wordsById.values()], word.simplified, word.id).slice(0, 6) : [];
    const { view, modelos } = fichaView({
      palabra: word,
      piezas,
      estado: wordStatusOf(card),
      proximo: nextReviewOf(card, deps.clock.nowMs(), (at) => deps.clock.utcOffsetMinutes(at)),
      relacionadas,
      onVolver: () => { void showDiccionario(); },
      onVerTrazos: () => { for (const animar of animaciones) { animar(); } },
      onPracticar: () => { void practicar(word); },
      onAbrir: (otra) => { void showFicha(otra); },
    });
    screen(view, 'diccionario');
    const animaciones = piezas.map((p, i) => mountAnimated(modelos[i] ?? view, p.character, p.data));
  }

  async function practicar(word: ContentWord): Promise<void> {
    await runWord(word, { wordId: word.id, kind: 'review' }, ['lienzo'], { actual: 1, total: 1 });
    await showFicha(word.id);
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
        mensajes.mostrar(es.ajustes.guardado, { duracionMs: MENSAJE_MS });
      })();
    };
    screen(
      ajustesView({ ritmo: settings.pace, tema: settings.theme, mano: settings.dominantHand, tamano: settings.textSize, onCambio }),
      'cuenta',
    );
  }

  async function showRespaldo(mensaje: { texto: string; error: boolean } | null = null): Promise<void> {
    const ultimo = Number((await deps.progress.getMeta('lastBackupMs')) ?? '0');
    const reviews = await deps.progress.listReviews();
    const antiguo = reviews.length > 0 && deps.clock.nowMs() - ultimo > BACKUP_REMINDER_DAYS * DAY_MS;
    screen(
      respaldoView({
        avisoAntiguo: antiguo,
        onExportar: () => { void exportarArchivo(); },
        onImportar: (archivo) => { void importarArchivo(archivo); },
      }),
      'cuenta',
    );
    if (mensaje !== null) {
      // ADR-0022: la confirmación se va a los 6 s; el error se queda hasta la siguiente acción.
      mensajes.mostrar(mensaje.texto, mensaje.error ? { aviso: true } : { duracionMs: MENSAJE_MS });
    }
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
      await showRespaldo({ texto: format(es.respaldo.importado, { n: resultado.added }), error: false });
    } else {
      await showRespaldo({ texto: ERRORES_RESPALDO[resultado.error], error: true });
    }
  }

  function showBienvenida(paso: 1 | 2 | 3): void {
    document.documentElement.dataset['vista'] = 'app';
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
      const progreso = { actual: session.log.length + 1, total: session.log.length + session.queue.length };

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

  /** Muestra la palabra en sus etapas. Devuelve el resultado de la etapa evaluada, o «salir». */
  async function runWord(word: ContentWord, item: QueueItem, stages: readonly Stage[], progreso: Progreso): Promise<WordResult | 'salir'> {
    const started = performance.now();
    mensajes.mostrar(null);
    // Tabla 6: solo cuenta la etapa evaluada (la última); Figura 3, nota: la palabra se califica al
    // terminar su último carácter.
    const evaluated: CharacterResult[] = [];
    const finalStage = stages[stages.length - 1];
    const piezas = piezasDe(word);
    // ADR-0021: la presentación abre la primera práctica de una palabra nueva.
    const conPresentacion = item.kind === 'new' && stages[0] === 'guia';
    const totalPasos = (conPresentacion ? 1 : 0) + stages.length;

    if (conPresentacion) {
      const seguir = await presentacion(word, piezas, progreso, totalPasos);
      if (seguir === 'salir') {
        return 'salir';
      }
    }
    for (const [s, stage] of stages.entries()) {
      for (const [index, pieza] of piezas.entries()) {
        // HU-04: el repaso cuenta los caracteres de la palabra; el aprendizaje, sus etapas.
        const pasos =
          item.kind === 'review'
            ? { total: piezas.length, actual: index + 1, nombre: etiquetaEtapa(stage, 'review') }
            : { total: totalPasos, actual: (conPresentacion ? 2 : 1) + s, nombre: etiquetaEtapa(stage, 'new') };
        const step = await quizStep({ word, item, stage, pieza, index, progreso, pasos, evaluada: stage === finalStage });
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

  function presentacion(word: ContentWord, piezas: { character: string; data: CharacterStrokes }[], progreso: Progreso, totalPasos: number): Promise<'seguir' | 'salir'> {
    return new Promise((resolve) => {
      const animaciones: (() => void)[] = [];
      const { view, modelos } = presentacionView({
        palabra: word,
        piezas,
        progreso,
        pasos: { total: totalPasos, actual: 1, nombre: es.sesion.presentacion },
        onSalir: () => { resolve('salir'); },
        onVerTrazos: () => { for (const animar of animaciones) { animar(); } },
        onEmpezar: () => { resolve('seguir'); },
      });
      root.replaceChildren(view);
      document.documentElement.dataset['vista'] = 'sesion';
      piezas.forEach((p, i) => { animaciones.push(mountAnimated(modelos[i] ?? view, p.character, p.data)); });
    });
  }

  function quizStep(p: {
    word: ContentWord;
    item: QueueItem;
    stage: Stage;
    pieza: { character: string; data: CharacterStrokes };
    index: number;
    progreso: Progreso;
    pasos: { total: number; actual: number; nombre: string };
    evaluada: boolean;
  }): Promise<QuizResult | 'salir'> {
    return new Promise((resolve) => {
      const acciones = { deshacer: (): void => undefined, verTrazos: (): void => undefined };
      const pantalla = trazoView({
        palabra: p.word,
        tipo: p.item.kind,
        stage: p.stage,
        indice: p.index,
        progreso: p.progreso,
        pasos: p.pasos,
        onSalir: () => { resolve('salir'); },
        onDeshacer: () => { acciones.deshacer(); },
        onVerTrazos: () => { acciones.verTrazos(); },
      });
      root.replaceChildren(pantalla.view);
      document.documentElement.dataset['vista'] = 'sesion';
      mensajes.mostrar(null);
      // ADR-0022: el mensaje se aparta de las herramientas del lienzo.
      mensajes.apartarDe(pantalla.herramientas);
      let error = false;
      const handle = startQuiz(pantalla.lienzo, p.pieza.character, p.pieza.data, {
        stage: p.stage,
        evaluated: p.evaluada,
        // Penpot: cuadrícula 田 al aprender y de nueve casillas al escribir de memoria.
        grid: p.item.kind === 'review' ? 'nueve' : 'tian',
        onChange: (attempt, event) => {
          // HU-02: el mensaje aparece con el trazo equivocado y se va con el siguiente acierto.
          if (event === 'mistake') {
            error = true;
          } else if (event === 'correct' || event === 'undo') {
            error = false;
          }
          mensajes.mostrar(error ? es.sesion.trazoEquivocado : null, { aviso: true });
          pantalla.rotulo({ pista: hintVisible(attempt) });
        },
      });
      acciones.deshacer = () => { handle.undo(); };
      acciones.verTrazos = () => { handle.animateOrder(); };
      void handle.done.then((r) => { resolve(r); });
    });
  }

  void showInicio();
}
