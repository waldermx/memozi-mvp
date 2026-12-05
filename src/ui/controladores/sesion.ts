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
  const progress: ProgressRepository = d.study.progress;
  const clock = d.study.clock;

  /** Revisión del ADR-0025: en la guía y el contorno, ver los trazos se confirma cada vez. */
  const confirmarTrazos = (): Promise<boolean> =>
    d.confirmar({ titulo: es.sesion.confirmarTrazosTitulo, texto: es.sesion.confirmarTrazosTexto, cancelar: es.sesion.seguirEscribiendo, aceptar: es.sesion.verTrazos });

  /** ADR-0023, regla 4: en la etapa evaluada, abrir el diccionario se confirma cada vez. */
  const confirmarDiccionario = (): Promise<boolean> =>
    d.confirmar({ titulo: es.sesion.confirmarTitulo, texto: es.sesion.confirmarTexto, cancelar: es.sesion.seguirEscribiendo, aceptar: es.sesion.abrirDiccionario });

  /** Pedido n.º 8: la ficha se abre sobre el ejercicio, que sigue en el mismo trazo al volver. */
  async function fichaEnSesion(word: ContentWord): Promise<void> {
    await d.trazosDe(word.level);
    const piezas = d.piezasDe(word);
    const card = await progress.getCard(word.id);
    const retry = pendingRetries(await progress.listReviewsForWord(word.id)).has(word.id);
    const audio = await d.audio.activo(word);
    const { view, modelos } = fichaSesionView({
      palabra: word,
      piezas,
      proximo: nextReviewOf(card, clock.nowMs(), (at) => clock.utcOffsetMinutes(at), retry),
      relacionadas: word.characters.length === 1 ? wordsContaining([...d.palabras.porId().values()], word.simplified, word.id).slice(0, 6) : [],
      ...(audio ? { onEscuchar: () => { d.audio.decir(word); } } : {}),
      onVerTrazos: () => { void d.ventanaTrazos(word, piezas); },
      onVolver: () => { ventana.close(); },
      onAbrir: (id) => { const otra = d.palabras.porId().get(id); if (otra !== undefined) { void fichaEnSesion(otra); } },
    });
    const ventana = dialogo({ etiqueta: format(es.sesion.fichaDe, { palabra: word.simplified }) }, view);
    const cerrada = abrirDialogo(ventana);
    piezas.forEach((p, i) => { d.montar(modelos[i] ?? view, p.character, p.data); });
    await cerrada;
  }

  function presentacion(word: ContentWord, piezas: readonly Pieza[], progreso: Progreso, salir: () => Promise<boolean>): Promise<'seguir' | 'salir' | 'conocida'> {
    return new Promise((resolve) => {
      // Pedido n.º 12 y ADR-0033: la X y el Atrás del sistema preguntan antes de salir.
      const pedirSalida = (): void => { void salir().then((si) => { if (si) { resolve('salir'); } }); };
      d.atras.fijar(pedirSalida);
      const { view, modelos } = presentacionView({
        palabra: word,
        piezas,
        progreso,
        pasos: { total: PASOS_APRENDIZAJE, actual: 1, nombre: es.sesion.presentacion },
        onSalir: () => { pedirSalida(); },
        // ADR-0046: «Ya me la sé» se confirma y marca la palabra como conocida.
        onYaMeLaSe: () => { void d.confirmar({ titulo: es.sesion.conocidaTitulo, texto: es.sesion.conocidaTexto, cancelar: es.sesion.continuarSesion, aceptar: es.sesion.yaMeLaSe }).then((si) => { if (si) { resolve('conocida'); } }); },
        onEmpezar: () => { resolve('seguir'); },
      });
      d.pantalla.pintar(view);
      d.raiz.dataset['vista'] = 'sesion';
      const animar = encadenar(piezas.map((p, i) => d.montar(modelos[i] ?? view, p.character, p.data)));
      if (d.raiz.dataset['movimiento'] !== 'reducido' && !d.movimientoReducido()) {
        animar();
      }
      void d.audio.activo(word).then((audio) => { if (audio && view.isConnected) { d.audio.decir(word); } });
    });
  }

  function quizStep(p: {
    word: ContentWord;
    item: SessionItem;
    stage: Stage;
    pieza: Pieza;
    index: number;
    progreso: Progreso;
    pasos: Pasos;
    evaluada: boolean;
    practica: boolean;
    pausa: boolean;
    audio: boolean;
    autoAudio: boolean;
    salir: () => Promise<boolean>;
    turno: { vioTrazos: boolean };
  }): Promise<{ result: QuizResult; pantalla: TrazoView } | 'salir'> {
    return new Promise((resolve) => {
      // ADR-0044: «No me lo sé» solo en el repaso.
      const herramientas = canvasTools(p.stage, { practice: p.practica, audio: p.audio, review: p.item.kind === 'review' });
      const acciones = { verTrazos: (): void => undefined, pista: (): void => undefined, diccionario: (): void => undefined, noLaSe: (): void => undefined };
      // Pedido n.º 12 y ADR-0033: la X y el Atrás del sistema preguntan antes de salir.
      const pedirSalida = (): void => { void p.salir().then((si) => { if (si) { pantalla.salir(); resolve('salir'); } }); };
      d.atras.fijar(pedirSalida);
      const pantalla = trazoView({
        palabra: p.word,
        tipo: p.item.kind,
        stage: p.stage,
        indice: p.index,
        progreso: p.progreso,
        pasos: p.pasos,
        herramientas,
        onSalir: () => { pedirSalida(); },
        onVerTrazos: () => { acciones.verTrazos(); },
        onPista: () => { acciones.pista(); },
        onDiccionario: () => { acciones.diccionario(); },
        onAudio: () => { d.audio.decir(p.word); },
        onNoLaSe: () => { acciones.noLaSe(); },
      });
      d.pantalla.pintar(pantalla.view);
      d.raiz.dataset['vista'] = 'sesion';
      if (p.audio && p.autoAudio) {
        d.audio.decir(p.word);
      }
      d.mensajes.mostrar(null);
      // ADR-0022: el mensaje se aparta de las herramientas del lienzo.
      d.mensajes.apartarDe(pantalla.herramientas);
      const handle = d.iniciarQuiz(pantalla.lienzo, p.pieza.character, p.pieza.data, {
        stage: p.stage,
        evaluated: p.evaluada,
        grid: 'tian',
      });
      const confirmaDiccionario = herramientas.some((t) => t.tool === 'diccionario' && t.confirm);
      const avisarTrazos = herramientas.some((t) => t.tool === 'verTrazos' && t.confirm);
      acciones.verTrazos = () => {
        if (!avisarTrazos) {
          handle.animateOrder();
          return;
        }
        void confirmarTrazos().then((si) => {
          if (si) {
            p.turno.vioTrazos = true;
            handle.animateOrder();
          }
        });
      };
      acciones.pista = () => { handle.hint(); };
      // ADR-0044: sin confirmación; la palabra se muestra y se califica «otra vez».
      acciones.noLaSe = () => { handle.giveUp(); };
      acciones.diccionario = () => {
        void (async () => {
          if (confirmaDiccionario && !(await confirmarDiccionario())) {
            return;
          }
          // ADR-0023, regla 4: abrirlo ya cuenta, aunque después se escriba sin errores.
          handle.dictionary();
          await fichaEnSesion(p.word);
        })();
      };
      void handle.done.then(async (r) => {
        if (p.pausa && r.gaveUp !== true) {
          // Pedido n.º 9: durante la animación del carácter terminado se dice cómo salió. En la
          // guía y el contorno no se califica, así que solo se nombra el motivo.
          const unCaracter = wordOutcome(p.item.kind, [p.pieza.character], [r]).outcome;
          const grade = p.evaluada && !p.practica ? gradeFromTrace(unCaracter) : null;
          d.mensajes.mostrar(p.turno.vioTrazos ? es.sesion.etapaRepetida : mensajeDe(grade), { aviso: grade === 'again' });
          await d.esperar(PAUSA_CARACTER_MS);
        }
        resolve({ result: r, pantalla });
      });
    });
  }

  /**
   * Un turno: la palabra en una etapa, carácter por carácter. Devuelve el resultado de sus
   * caracteres (solo cuenta si la etapa es el lienzo en blanco, Tabla 6), o «salir».
   */
  async function runTurn(
    word: ContentWord,
    item: SessionItem,
    progreso: Progreso,
    opciones: { readonly practica?: boolean; readonly presentar?: boolean; readonly confirmarSalida?: () => Promise<boolean> } = {},
  ): Promise<WordResult | 'salir' | 'conocida'> {
    const { practica = false, presentar = false } = opciones;
    // Practicar desde la ficha no es una sesión: se sale sin preguntar (ADR-0015).
    const salir = async (): Promise<boolean> => (opciones.confirmarSalida === undefined ? true : opciones.confirmarSalida());
    const started = d.ahoraMs();
    d.mensajes.mostrar(null);
    const stage = item.helpStage;
    const evaluada = stage === 'lienzo';
    const resultados: CharacterResult[] = [];
    const piezas = d.piezasDe(word);
    const audio = await d.audio.activo(word);
    // Revisión del ADR-0025: basta con ver los trazos en un carácter para repetir la etapa de la palabra.
    const turno = { vioTrazos: false };
    let ultima: TrazoView | undefined;
    // ADR-0021: la presentación abre el primer turno de una palabra nueva.
    if (presentar) {
      const seguir = await presentacion(word, piezas, progreso, salir);
      if (seguir === 'salir') {
        return 'salir';
      }
      if (seguir === 'conocida') { return 'conocida'; }
    }
    for (const [index, pieza] of piezas.entries()) {
      // HU-04: el repaso cuenta los caracteres de la palabra; el aprendizaje, sus etapas (ADR-0021).
      const pasos =
        item.kind === 'review'
          ? { total: piezas.length, actual: index + 1, nombre: etiquetaEtapa(stage, 'review') }
          : { total: PASOS_APRENDIZAJE, actual: PASO_DE_ETAPA[stage], nombre: etiquetaEtapa(stage, 'new') };
      // Pedido n.º 9: el último carácter de la etapa evaluada no se pausa; la palabra se cierra con «Continuar».
      const pausa = !(evaluada && !practica && index === piezas.length - 1);
      const step = await quizStep({ word, item, stage, pieza, index, progreso, pasos, evaluada, practica, pausa, audio, autoAudio: index === 0 && !presentar, salir, turno });
      if (step === 'salir') {
        return 'salir';
      }
      resultados.push(step.result);
      ultima = step.pantalla;
      // ADR-0044: «No me lo sé» termina la palabra; los caracteres que faltan no se escriben.
      if (step.result.gaveUp === true) {
        if (piezas.length > 1) {
          // Regla 2: el lienzo muestra la palabra completa.
          const modelos = palabraCompleta(step.pantalla.lienzo, word);
          piezas.forEach((p, i) => { const modelo = modelos[i]; if (modelo !== undefined) { d.montar(modelo, p.character, p.data); } });
        }
        break;
      }
    }
    if (ultima === undefined) {
      throw new Error(format(es.errores.palabraInexistente, { id: word.id }));
    }
    return {
      result: wordOutcome(item.kind, word.characters, resultados),
      durationMs: Math.round(d.ahoraMs() - started),
      pantalla: ultima,
      vioTrazos: turno.vioTrazos,
    };
  }

  async function correr(initial: StudySession, alTerminar?: () => Promise<void>): Promise<void> {
    // ADR-0041, regla 4: solo se espera si la cola tiene palabras de un nivel aún sin trazos.
    const niveles = new Set(initial.queue.flatMap((item) => { const w = d.palabras.porId().get(item.wordId); return w === undefined ? [] : [w.level]; }));
    await Promise.all([...niveles].map((level) => d.trazosDe(level)));
    let session = startSession(initial.queue);
    // Pedido n.º 12: la X pregunta antes de salir y dice cuántas palabras faltan.
    const confirmarSalida = (): Promise<boolean> => {
      const n = remainingWords(session);
      return d.confirmar({
        titulo: es.sesion.salirTitulo,
        texto: n === 1 ? es.sesion.quedan.uno : format(es.sesion.quedan.varios, { n }),
        cancelar: es.sesion.continuarSesion,
        aceptar: es.sesion.guardarSalir,
      });
    };
    const startedAtMs = clock.nowMs();
    // Pedido n.º 29 y ADR-0034: al pasar a segundo plano (Inicio, recientes, pantalla apagada) se
    // guarda la sesión, porque Android puede cerrar la app sin avisar. El mismo identificador
    // actualiza el registro si la sesión sigue.
    const sessionId = d.study.ids.newId();
    const guardar = (): Promise<unknown> => closeSession(d.study, session, startedAtMs, sessionId);
    const alOcultar = (): void => {
      if (d.documento.visibilityState === 'hidden') {
        void guardar();
      }
    };
    d.documento.addEventListener('visibilitychange', alOcultar);
    const terminar = async (): Promise<void> => {
      d.documento.removeEventListener('visibilitychange', alOcultar);
      await guardar();
    };
    // ADR-0021: la palabra nueva se presenta en su primer turno.
    const presentadas = new Set<string>();
    for (let item = currentItem(session); item !== undefined; item = currentItem(session)) {
      const word = d.palabras.porId().get(item.wordId);
      if (word === undefined) {
        throw new Error(format(es.errores.palabraInexistente, { id: item.wordId }));
      }
      const presentar = item.kind === 'new' && !presentadas.has(word.id);
      presentadas.add(word.id);
      const result = await runTurn(word, item, sessionProgress(session), { presentar, confirmarSalida });
      if (result === 'salir') {
        // Tabla 9 y §3.4: salir a media sesión guarda lo terminado; la palabra en curso no cuenta.
        await terminar();
        await (alTerminar ?? d.alInicio)();
        return;
      }
      if (result === 'conocida') {
        await markKnownWord(d.study, word.id);
        session = skipItem(session);
        continue;
      }
      if (item.helpStage !== 'lienzo') {
        // Revisión del ADR-0025 por el autor: si vio los trazos, la palabra vuelve en la misma etapa.
        session = result.vioTrazos ? repeatStage(session) : advanceStage(session);
        const alcanzada = nextStage(item.helpStage);
        if (!result.vioTrazos && item.kind === 'new' && alcanzada !== null) {
          // Pedido n.º 29 y ADR-0034: la etapa superada se guarda al instante.
          await recordStageReached(progress, word.id, alcanzada);
        }
        continue;
      }
      const recorded = await recordWordOutcome(d.study, {
        wordId: word.id,
        outcome: result.result.outcome,
        errorsByChar: result.result.errorsByChar,
        durationMs: result.durationMs,
      });
      const grade = recorded.grade ?? 'good';
      // Pedido n.º 9, HU-04 y RF-05: la calificación y la fecha del próximo repaso, hasta «Continuar».
      const proximo = nextReviewOf(recorded.card, clock.nowMs(), (at) => clock.utcOffsetMinutes(at));
      const detalle =
        grade === 'again'
          ? es.sesion.vuelve
          : format(es.sesion.proximo, { cuando: proximoTexto(proximo) });
      // El repaso ya está guardado: también cuenta si se sale desde la pantalla de cierre.
      const outcome = result.result.outcome;
      const clean = outcome.errors === 0 && outcome.hints === 0 && !outcome.dictionaryOpened && outcome.gaveUp !== true;
      session = completeItem(session, grade, recorded.card?.helpStage, clean);
      const continuar = result.pantalla.cerrar(detalle);
      d.mensajes.mostrar(mensajeDe(grade), { aviso: grade === 'again' });
      if (await continuar === 'salir') {
        await terminar();
        await (alTerminar ?? d.alInicio)();
        return;
      }
    }
    await terminar();
    if (alTerminar !== undefined) {
      // Figura 2: la práctica guiada del primer uso sigue con la sugerencia de instalar.
      await alTerminar();
      return;
    }
    const after = await prepareSession(d.study);
    const summary = summarizeSession(session, after.nextDueMs);
    d.pantalla.mostrar(
      summaryView({
        reviewed: summary.reviewed,
        newWords: summary.newWords,
        firstTryCorrect: summary.firstTryCorrect,
        nuevas: summary.newWordIds.flatMap((id) => d.palabras.porId().get(id) ?? []),
        proximo: d.cuando(summary.nextDueMs),
        onVolver: () => { void d.alInicio(); },
      }),
      null,
      () => { void d.alInicio(); },
    );
  }

  return {
    correr,
    practicar: async (word) => {
      await runTurn(word, { wordId: word.id, kind: 'review', helpStage: 'lienzo' }, { actual: 1, total: 1 }, { practica: true });
    },
  };
}
