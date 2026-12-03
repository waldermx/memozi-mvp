import { addedWords, addToStudy, markKnownWord, prepareSession, recordStageReached, recordWordOutcome, type StudyDeps } from '../application/study';
import { exportBackup, importBackup } from '../application/backup-use-cases';
import { backupReminderDue } from '../domain/backup';
import { closeSession } from '../application/session-use-cases';
import { nextStage, type HelpStage } from '../domain/help-stage';
import { groupByLesson } from '../domain/lessons';
import type { CharacterStrokes, ContentCatalog, ContentWord, ProgressRepository, StrokeSource } from '../application/ports';
import { dailyReviews, heatmapOf, levelBreakdown, reviewForecast, streakOf, studyTotals } from '../domain/progress-stats';
import { pendingRetries } from '../domain/queue';
import { advanceStage, completeItem, currentItem, repeatStage, remainingWords, sessionProgress, skipItem, startSession, summarizeSession, type SessionItem, type StudySession } from '../domain/session';
import { changeSetting, DEFAULT_SETTINGS, newWordsPerDay, resetSettings, themeAttribute, type HskLevel, type Pace, type SettingField, type Settings, type SettingValues, type Theme, type ThemeMode } from '../domain/settings';
import { encadenar } from './escritura/cadena';
import { mountAnimated, startQuiz, type QuizResult, type Stage } from './escritura/hanzi-writer-quiz';
import { matchesQuery, searchRank } from '../domain/search';
import { filterDictionary, nextReviewOf, wordStatusOf, wordsContaining, type WordStatus } from '../domain/word-status';
import type { CardState } from '../domain/card';
import { localDayKey, localDaysBetween } from '../domain/calendar';
import { wordOutcome, type CharacterResult, type WordOutcome } from '../domain/word-outcome';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import { boton, dialogo, navegacion, tarjeta } from './componentes';
import type { Atras } from './atras';
import type { AbrirArchivo, GuardarArchivo } from './respaldo';
import type { Pronunciacion } from './audio';
import type { Instalacion } from './instalacion';
import { h } from './dom';
import { canvasTools } from '../domain/canvas-tools';
import { gradeFromTrace, type Grade } from '../domain/grading';
import { contenidoDiccionario, diccionarioView, fichaSesionView, fichaView, proximoTexto, type Filtros } from './diccionario';
import { montarMensajes } from './mensajes';
import { etiquetaEtapa, ordenDeTrazos, palabraCompleta, presentacionView, trazoView, type Progreso, type TrazoView } from './sesion';
import { acercaView, avancesVacioView, avancesView, ajustesView, bienvenidaView, cuentaView, homeView, instalacionView, summaryView, type EleccionInicial, type OrigenImportar, type Tab } from './views';

/**
 * Controlador de la interfaz: dirige las pantallas, la sesión de estudio y el primer uso.
 * Recibe sus dependencias ya construidas (composición en src/main.ts).
 */

export interface AppDeps extends StudyDeps {
  readonly progress: ProgressRepository;
  readonly catalog: ContentCatalog;
  readonly characterData: StrokeSource;
  /** ADR-0041, regla 4: se resuelve cuando están los trazos del nivel (HSK 1 a 3, al instante). */
  readonly trazosDe: (level: HskLevel) => Promise<void>;
  /** Figura 2: el aviso de instalación, escuchado desde el arranque (src/main.ts). */
  readonly instalacion: Instalacion;
  /** Pedido n.º 12 y ADR-0033: el Atrás del sistema, conectado al historial o al APK en src/main.ts. */
  readonly atras: Atras;
  /** HU-12 y Tabla 7: descarga en la PWA; caché y menú de compartir en el APK (src/main.ts). */
  readonly guardarArchivo: GuardarArchivo;
  /** Pedido n.º 34: en el APK, «Importar» abre el selector de Android; en la PWA es null (campo de archivo). */
  readonly abrirArchivo: AbrirArchivo | null;
  /** ADR-0037: HSK 4 a 6, descargables en la PWA e incluidos en el APK (src/main.ts). */
  /** ADR-0036: grabación de audio-cmn, o la voz local del sistema (ADR-0029). */
  readonly pronunciacion: Pronunciacion;
}

/** ADR-0022: las confirmaciones se retiran solas; el aviso del lienzo dura hasta el siguiente acierto. */
const MENSAJE_MS = 6000;
const GUIDED_WORD = '一';
/** Penpot «Bienvenida 1 de 3» anima 永, que no está en el paquete; 学 («estudiar») es de HSK 1. */
const CARACTER_BIENVENIDA = '学';

/** ADR-0021: el indicador de una palabra nueva marca presentación, guía, contorno y lienzo. */
const PASOS_APRENDIZAJE = 4;
const PASO_DE_ETAPA: Readonly<Record<HelpStage, number>> = { guia: 2, contorno: 3, lienzo: 4 };

const ERRORES_RESPALDO = {
  'formato-invalido': es.respaldo.errorFormato,
  'version-no-soportada': es.respaldo.errorVersion,
  'repaso-invalido': es.respaldo.errorRepaso,
} as const;

interface WordResult {
  readonly result: WordOutcome;
  readonly durationMs: number;
  /** La pantalla del último carácter, donde se cierra la palabra (pedido n.º 9). */
  readonly pantalla: TrazoView;
  /** Revisión del ADR-0025: se confirmó «Ver trazos» en la guía o el contorno, así que la etapa se repite. */
  readonly vioTrazos: boolean;
}

/**
 * Pedido n.º 9: entre caracteres, la sesión sigue sola después de la animación del carácter
 * terminado. Al terminar la palabra espera «Continuar» (decisión del autor; WCAG 2.2.1).
 */
const PAUSA_CARACTER_MS = 1500;

function mensajeDe(grade: Grade | null): string | null {
  return grade === null ? null : es.sesion.nota[grade];
}

export function startApp(root: HTMLElement, deps: AppDeps): void {
  // El índice por id se rehace si el catálogo devuelve una lista nueva.
  let palabrasIndexadas: readonly ContentWord[] = [];
  let indice = new Map<string, ContentWord>();
  function wordsById(): ReadonlyMap<string, ContentWord> {
    const words = deps.catalog.words();
    if (words !== palabrasIndexadas) {
      palabrasIndexadas = words;
      indice = new Map(words.map((w) => [w.id, w]));
    }
    return indice;
  }
  /** RF-15 y ADR-0041: los niveles con palabras en el catálogo, de menor a mayor. */
  function nivelesDisponibles(): HskLevel[] {
    return [...new Set(deps.catalog.words().map((w) => w.level))].sort((a, b) => a - b);
  }
  // ADR-0022: la región de mensajes se monta una sola vez, fuera de #app, que se repinta entero.
  const mensajes = montarMensajes();
  const oscuroDelSistema = window.matchMedia('(prefers-color-scheme: dark)');
  /** ADR-0036 y ADR-0029: la palabra tiene grabación o hay voz local, y el audio está activado (ADR-0028). */
  async function audioActivo(word: ContentWord): Promise<boolean> {
    return deps.pronunciacion.fuente(word) !== null && ((await deps.progress.getSettings()) ?? DEFAULT_SETTINGS).audio;
  }
  const decir = (word: ContentWord): void => { void deps.pronunciacion.decir(word); };
  // Tabla 14: el día de los avances y del nombre del respaldo es el del reloj local.
  const dayKey = (ms: number): string => localDayKey(ms, (at) => deps.clock.utcOffsetMinutes(at));

  /** Pedido n.º 27: cada pantalla nueva empieza arriba, con su barra a la vista. */
  function pintar(...nodes: HTMLElement[]): void {
    root.replaceChildren(...nodes);
    window.scrollTo(0, 0);
  }

  /**
   * Pinta una pantalla con la barra inferior (Figura 1). ADR-0033: Atrás hace lo que `volver`; sin él,
   * una pestaña vuelve a Inicio, y desde Inicio (o una pantalla sin pestaña) se sale de la app.
   */
  function screen(content: HTMLElement, tab: Tab | null, volver?: () => void): void {
    deps.atras.fijar(volver ?? (tab === null || tab === 'inicio' ? null : () => { void showInicio(); }));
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
            { id: 'cuenta', texto: es.nav.cuenta, icono: 'user', onClick: () => { void showCuenta(); } },
          ],
        }),
      );
    }
    pintar(...nodes);
  }

  async function applyStoredSettings(): Promise<Settings> {
    const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
    // ADR-0020 y ADR-0028: el tema y el modo se aplican con data-theme en <html>.
    const raiz = document.documentElement;
    raiz.dataset['theme'] = themeAttribute(settings.theme, settings.mode, oscuroDelSistema.matches);
    raiz.dataset['tamano'] = settings.textSize;
    // ADR-0028: reducir movimiento se suma a la preferencia del sistema (styles.css).
    if (settings.reduceMotion) {
      raiz.dataset['movimiento'] = 'reducido';
    } else {
      delete raiz.dataset['movimiento'];
    }
    return settings;
  }
  // ADR-0028: con el modo «Sistema», el tema sigue al dispositivo sin recargar.
  oscuroDelSistema.addEventListener('change', () => { void applyStoredSettings(); });

  /** Los repasos están disponibles durante todo el día local. */
  function cuando(ms: number | null): string | null {
    if (ms === null) {
      return null;
    }
    const dias = localDaysBetween(deps.clock.nowMs(), ms, (at) => deps.clock.utcOffsetMinutes(at));
    return proximoTexto({ kind: 'dias', dias });
  }

  async function showInicio(): Promise<void> {
    const stored = await deps.progress.getSettings();
    const reviews = await deps.progress.listReviews();
    if (stored === undefined && reviews.length === 0) {
      showBienvenida(1);
      return;
    }
    await applyStoredSettings();
    const { session, nextDueMs, newAvailable, newAvailableCount } = await prepareSession(deps);
    // HU-09 y ADR-0031: los dos mapas de actividad, como en Penpot «Inicio».
    const reloj = { nowMs: deps.clock.nowMs(), utcOffset: (at: number) => deps.clock.utcOffsetMinutes(at) };
    const racha = streakOf({ reviews, ...reloj });
    const mapa = heatmapOf({ reviews, ...reloj });
    screen(
      homeView({
        pendientes: session.queue.filter((i) => i.kind === 'review').length,
        nuevas: session.queue.filter((i) => i.kind === 'new').length,
        siguiente: cuando(nextDueMs),
        puedeAprenderMas: newAvailable,
        racha: mapa.some((semana) => semana.some((d) => d.repasos > 0)) ? { dias: racha.dias, mapa } : null,
        onDiccionario: () => { void showDiccionario(); },
        onEmpezar: () => { void runSession(session); },
        // El aprendizaje extra pide una cantidad y advierte sobre los repasos que generará.
        onAprenderMas: () => {
          void (async () => {
            const settings = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
            const cantidad = await pedirPalabrasExtra(newAvailableCount, newWordsPerDay(settings.pace));
            if (cantidad === null) { return; }
            const extra = await prepareSession(deps, { extraNewWords: cantidad });
            if (extra.session.queue.length === 0) {
              await showInicio();
              return;
            }
            await runSession(extra.session);
          })();
        },
        respaldo: (await respaldoPendiente(reviews)) ? { onExportar: () => { void exportarArchivo(showInicio); } } : null,
        primeraVez: reviews.length === 0,
      }),
      'inicio',
    );
  }

  /** Tabla 7: «aviso tras 14 días sin respaldo». */
  async function respaldoPendiente(reviews: readonly { readonly atMs: number }[]): Promise<boolean> {
    const lastBackupMs = Number((await deps.progress.getMeta('lastBackupMs')) ?? '0');
    return backupReminderDue({ reviews, lastBackupMs, nowMs: deps.clock.nowMs() });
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
    // ADR-0042: los niveles en práctica se agregan y se quitan desde aquí, nivel por nivel.
    let practica = ((await deps.progress.getSettings()) ?? DEFAULT_SETTINGS).practiceLevels;
    const alternarNivel = (nivel: number): void => {
      void (async () => {
        const actual = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
        const estaba = actual.practiceLevels.includes(nivel as HskLevel);
        const siguiente = (estaba ? actual.practiceLevels.filter((n) => n !== nivel) : [...actual.practiceLevels, nivel as HskLevel]).sort((a, b) => a - b);
        await deps.progress.saveSettings(changeSetting(actual, 'practiceLevels', siguiente, deps.clock.nowMs()));
        practica = siguiente;
        pintar();
        // El foco vuelve al botón del mismo nivel, que ahora dice lo contrario.
        const nombre = format(estaba ? es.diccionario.agregarNivel : es.diccionario.quitarNivel, { n: nivel });
        [...resultados.querySelectorAll('button')].find((b) => b.textContent === nombre)?.focus();
        mensajes.mostrar(format(estaba ? es.diccionario.nivelQuitado : es.diccionario.nivelAgregado, { n: nivel }), { duracionMs: MENSAJE_MS });
      })();
    };
    const statusOf = (id: string): WordStatus => wordStatusOf(cards.get(id));
    const pintar = (): void => {
      const candidatas = busqueda.trim() === '' ? [...wordsById().values()] : [...wordsById().values()].filter((w) => matchesQuery(w, busqueda));
      const visibles = filterDictionary(candidatas, { levels: filtros.niveles, statuses: filtros.estados }, statusOf);
      // HU-01: la agrupación por nivel y lección vive en el dominio (Tabla 15, criterio 2). ADR-0032: con
      // una búsqueda, una sola lista ordenada por relevancia.
      const lecciones =
        busqueda.trim() === ''
          ? groupByLesson(visibles).map((g) => ({
              titulo: format(es.lecciones.leccion, { nivel: g.level, n: g.lesson }),
              nivel: g.level,
              // ADR-0038: todas las palabras de una lección comparten el título del tema.
              ...(g.words[0]?.lessonTitle === undefined ? {} : { tema: g.words[0].lessonTitle }),
              palabras: g.words.map((palabra) => ({ palabra, estado: statusOf(palabra.id) })),
            }))
          : [{
              titulo: format(es.diccionario.tituloResultados, { n: visibles.length }),
              palabras: [...visibles].sort((a, b) => searchRank(a, busqueda) - searchRank(b, busqueda)).map((palabra) => ({ palabra, estado: statusOf(palabra.id) })),
            }];
      resultados.replaceChildren(...contenidoDiccionario({ lecciones, busqueda, onAbrir: (id) => { void showFicha(id); }, practica: { niveles: practica, onAlternar: alternarNivel } }));
    };
    const alternar = <T,>(lista: readonly T[], v: T): T[] => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);
    const repintarTodo = (): void => {
      void showDiccionario();
    };
    const { view, resultados } = diccionarioView({
      filtros,
      busqueda,
      niveles: nivelesDisponibles(),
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
    const word = wordsById().get(id);
    if (word === undefined) {
      throw new Error(format(es.errores.palabraInexistente, { id }));
    }
    await deps.trazosDe(word.level);
    const cards = await cardsById();
    const card = cards.get(id);
    const retry = pendingRetries(await deps.progress.listReviewsForWord(id)).has(id);
    const piezas = piezasDe(word);
    const audio = await audioActivo(word);
    const agregada = (await addedWords(deps.progress)).includes(id);
    const relacionadas = word.characters.length === 1 ? wordsContaining([...wordsById().values()], word.simplified, word.id).slice(0, 6) : [];
    const { view, modelos } = fichaView({
      palabra: word,
      piezas,
      estado: wordStatusOf(card),
      proximo: nextReviewOf(card, deps.clock.nowMs(), (at) => deps.clock.utcOffsetMinutes(at), retry),
      relacionadas,
      onVolver: () => { void showDiccionario(); },
      onVerTrazos: () => { void ventanaTrazos(word, piezas); },
      onPracticar: () => { void practicar(word); },
      onAbrir: (otra) => { void showFicha(otra); },
      ...(audio ? { onEscuchar: () => { decir(word); } } : {}),
      // Tabla 7 y ADR-0032: solo una palabra sin empezar se agrega a mi estudio.
      estudio: card !== undefined ? null : agregada ? 'agregada' : 'agregar',
      onAgregar: () => { void addToStudy(deps.progress, id).then(() => showFicha(id)); },
    });
    screen(view, 'diccionario', () => { void showDiccionario(); });
    // Pedido n.º 1: los caracteres de la palabra se animan uno por uno.
    piezas.forEach((p, i) => { mountAnimated(modelos[i] ?? view, p.character, p.data); });
  }

  async function practicar(word: ContentWord): Promise<void> {
    await runTurn(word, { wordId: word.id, kind: 'review', helpStage: 'lienzo' }, { actual: 1, total: 1 }, { practica: true });
    await showFicha(word.id);
  }

  /** HU-09, RF-11 y ADR-0031: Penpot «Avances» y, sin repasos, «Avances · sin datos». */
  async function showAvances(): Promise<void> {
    const reviews = await deps.progress.listReviews();
    if (reviews.length === 0) {
      screen(avancesVacioView({ onEmpezar: () => { void prepareSession(deps).then((p) => runSession(p.session)); } }), 'avances');
      return;
    }
    const cards = await deps.progress.listCards();
    const words = [...wordsById().values()];
    const reloj = { nowMs: deps.clock.nowMs(), utcOffset: (at: number) => deps.clock.utcOffsetMinutes(at) };
    const retryWordIds = pendingRetries(reviews);
    const actividad = dailyReviews({ reviews, ...reloj });
    screen(
      avancesView({
        niveles: levelBreakdown({ words, cards, retryWordIds, ...reloj }),
        // ADR-0049: las cifras de Anki, con el día local y el registro propio.
        hoy: actividad.at(-1) ?? { dia: '', repasos: 0, retenidos: 0, limpios: 0, ms: 0 },
        totales: studyTotals({ reviews, ...reloj }),
        actividad,
        prevision: reviewForecast({ cards, retryWordIds, ...reloj, dias: 30 }),
      }),
      'avances',
    );
  }

  /** Penpot «Cuenta»: respaldo, plan, ajustes y licencias (Figura 1). */
  async function showCuenta(mensaje: { texto: string; error: boolean } | null = null): Promise<void> {
    const antiguo = await respaldoPendiente(await deps.progress.listReviews());
    screen(
      cuentaView({
        avisoRespaldo: antiguo,
        onExportar: () => { void exportarArchivo(() => showCuenta()); },
        importar: origenImportar(importarArchivo),
        onAjustes: () => { void showAjustes(); },
        onAcerca: () => { showAcerca(); },
      }),
      'cuenta',
    );
    if (mensaje !== null) {
      // ADR-0022: la confirmación se va a los 6 s; el error se queda hasta la siguiente acción.
      mensajes.mostrar(mensaje.texto, mensaje.error ? { aviso: true } : { duracionMs: MENSAJE_MS });
    }
  }

  function showAcerca(): void {
    screen(acercaView({ onVolver: () => { void showCuenta(); } }), 'cuenta', () => { void showCuenta(); });
  }

  /** Penpot «Ajustes» (HU-11, RF-13, ADR-0028): cada cambio se guarda al instante con su fecha. */
  async function showAjustes(): Promise<void> {
    const settings = await applyStoredSettings();
    const guardar = async (next: Settings, texto: string): Promise<void> => {
      await deps.progress.saveSettings(next);
      await applyStoredSettings();
      mensajes.mostrar(texto, { duracionMs: MENSAJE_MS });
    };
    const onCambio = (campo: SettingField, valor: SettingValues[SettingField]): void => {
      void (async () => {
        const actual = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
        // Tabla 9: cada cambio lleva la fecha de su campo.
        await guardar(changeSetting(actual, campo, valor, deps.clock.nowMs()), es.ajustes.guardado);
      })();
    };
    const onRestablecer = (): void => {
      void (async () => {
        if (!(await confirmar({ titulo: es.ajustes.restablecerTitulo, texto: es.ajustes.restablecerTexto, cancelar: es.comun.cancelar, aceptar: es.ajustes.confirmarRestablecer }))) {
          return;
        }
        const actual = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
        // ADR-0028, regla 8: con la fecha de hoy, para que un respaldo anterior no lo deshaga.
        await guardar(resetSettings(actual, deps.clock.nowMs()), es.ajustes.restablecidos);
        await showAjustes();
        mensajes.mostrar(es.ajustes.restablecidos, { duracionMs: MENSAJE_MS });
      })();
    };
    screen(
      ajustesView({
        valores: settings,
        porDia: { relajado: newWordsPerDay('relajado'), estandar: newWordsPerDay('estandar'), intensivo: newWordsPerDay('intensivo') },
        // ADR-0036, regla 6: el interruptor aparece si alguna palabra tiene grabación o hay voz.
        audioDisponible: deps.pronunciacion.hayVoz() || deps.catalog.words().some((w) => w.audio !== undefined),
        onCambio: (campo, valor) => { onCambio(campo, valor as SettingValues[SettingField]); },
        onRestablecer,
        onVolver: () => { void showCuenta(); },
      }),
      'cuenta',
      () => { void showCuenta(); },
    );
  }

  /**
   * HU-12 y Tabla 7: la fecha del respaldo solo se anota si el archivo se guardó o se compartió;
   * si falta espacio se informa y la app sigue abierta. `volver` repinta la pantalla de origen.
   */
  async function exportarArchivo(volver: () => Promise<void>): Promise<void> {
    const ahora = deps.clock.nowMs();
    const nombre = `memozi-respaldo-${dayKey(ahora)}.json`;
    let resultado: 'guardado' | 'cancelado';
    try {
      resultado = await deps.guardarArchivo(nombre, await exportBackup({ progress: deps.progress, nowMs: () => ahora }));
    } catch (error: unknown) {
      console.error(error);
      mensajes.mostrar(es.respaldo.errorExportar, { aviso: true });
      return;
    }
    if (resultado === 'cancelado') {
      return;
    }
    await deps.progress.setMeta('lastBackupMs', String(ahora));
    await volver();
    mensajes.mostrar(format(es.respaldo.exportado, { archivo: nombre }), { duracionMs: MENSAJE_MS });
  }

  /** Pedido n.º 34: el campo de archivo en la PWA; el selector de Android en el APK. */
  function origenImportar(alTexto: (texto: string) => Promise<void>): OrigenImportar {
    const abrir = deps.abrirArchivo;
    if (abrir === null) {
      return { tipo: 'archivo', onArchivo: (archivo) => { void archivo.text().then(alTexto); } };
    }
    return {
      tipo: 'selector',
      onPulsar: () => {
        void abrir().then(
          (elegido) => (elegido === null ? undefined : alTexto(elegido.texto)),
          (error: unknown) => {
            console.error(error);
            mensajes.mostrar(es.respaldo.errorLeer, { aviso: true });
          },
        );
      },
    };
  }

  async function importarArchivo(texto: string): Promise<void> {
    const resultado = await importBackup(deps, texto);
    if (resultado.ok) {
      await applyStoredSettings();
      await showCuenta({ texto: format(es.respaldo.importado, { n: resultado.added }), error: false });
    } else {
      await showCuenta({ texto: ERRORES_RESPALDO[resultado.error], error: true });
    }
  }

  /** Lo elegido en la bienvenida; «Atrás» lo conserva y «Saltar» lo guarda (HU-08, Figura 2). */
  let eleccion: EleccionInicial = { practiceLevels: DEFAULT_SETTINGS.practiceLevels, pace: DEFAULT_SETTINGS.pace, theme: DEFAULT_SETTINGS.theme, mode: DEFAULT_SETTINGS.mode };
  let elegido = false;

  /** Penpot «Bienvenida 1 a 3»: tres pantallas antes de la práctica guiada (HU-08). */
  function showBienvenida(paso: 1 | 2 | 3): void {
    document.documentElement.dataset['vista'] = 'app';
    const { view, modelo } = bienvenidaView({
      paso,
      eleccion,
      porDia: { relajado: newWordsPerDay('relajado'), estandar: newWordsPerDay('estandar'), intensivo: newWordsPerDay('intensivo') },
      onElegir: (campo, valor) => {
        eleccion = { ...eleccion, [campo]: valor };
        elegido = true;
        if (campo === 'theme' || campo === 'mode') {
          // El tema se ve al elegirlo, antes de guardarlo.
          document.documentElement.dataset['theme'] = themeAttribute(eleccion.theme as Theme, eleccion.mode as ThemeMode, oscuroDelSistema.matches);
        }
      },
      onSiguiente: () => { if (paso === 3) { void empezarDesdeBienvenida(); } else { showBienvenida(paso === 1 ? 2 : 3); } },
      onAtras: () => { showBienvenida(paso === 3 ? 2 : 1); },
      onSaltar: () => { void guardarEleccion().then(showInicio); },
      importar: origenImportar(importarEnBienvenida),
    });
    // ADR-0033: Atrás hace lo que «Atrás» de la bienvenida; desde la primera pantalla, sale de la app.
    deps.atras.fijar(paso === 1 ? null : () => { showBienvenida(paso === 3 ? 2 : 1); });
    pintar(view);
    if (modelo !== null) {
      const datos = deps.characterData(CARACTER_BIENVENIDA);
      if (datos !== undefined) {
        // Penpot «Bienvenida 1 de 3» muestra 永, que no está en el paquete de HSK 1 a 3; se usa 学, fijo.
        mountAnimated(modelo, CARACTER_BIENVENIDA, datos);
      }
    }
  }

  /**
   * HU-08: omitir aplica los valores predeterminados (Pressman, 2010, p. 315); lo que ya se eligió en la
   * bienvenida se guarda con su fecha (Tabla 9).
   */
  async function guardarEleccion(): Promise<void> {
    if (!elegido) {
      await deps.progress.saveSettings(DEFAULT_SETTINGS);
      return;
    }
    const now = deps.clock.nowMs();
    // ADR-0042: los niveles elegidos, sin repetir y en orden; puede quedar vacío.
    let s = changeSetting(DEFAULT_SETTINGS, 'practiceLevels', [...new Set(eleccion.practiceLevels as HskLevel[])].sort((a, b) => a - b), now);
    s = changeSetting(s, 'pace', eleccion.pace as Pace, now);
    s = changeSetting(s, 'theme', eleccion.theme as Theme, now);
    s = changeSetting(s, 'mode', eleccion.mode as ThemeMode, now);
    await deps.progress.saveSettings(s);
  }

  /** Figura 2: después de las tres pantallas, la práctica guiada con 一 y la sugerencia de instalar. */
  async function empezarDesdeBienvenida(): Promise<void> {
    await guardarEleccion();
    await applyStoredSettings();
    await runSession(startSession([{ wordId: GUIDED_WORD, kind: 'new' }]), showInstalacion);
  }

  /** I-2 del autor: con un respaldo válido se entra directo al inicio; si no, se avisa y se sigue aquí. */
  async function importarEnBienvenida(texto: string): Promise<void> {
    const resultado = await importBackup(deps, texto);
    if (!resultado.ok) {
      mensajes.mostrar(ERRORES_RESPALDO[resultado.error], { aviso: true });
      return;
    }
    await showInicio();
    mensajes.mostrar(format(es.respaldo.importado, { n: resultado.added }), { duracionMs: MENSAJE_MS });
  }

  /**
   * Figura 2: «sugerir instalar la PWA y pedir almacenamiento persistente». El navegador decide si lo
   * concede; en Chromium suele concederlo a un sitio instalado o muy usado.
   */
  async function showInstalacion(): Promise<void> {
    const pintar = (persistente: boolean | null): void => {
      screen(
        instalacionView({
          puedeInstalar: deps.instalacion.disponible(),
          persistente,
          onInstalar: () => {
            deps.instalacion.instalar();
            pintar(persistente);
          },
          onInicio: () => { void showInicio(); },
        }),
        null,
        () => { void showInicio(); },
      );
    };
    pintar(null);
    const persistente = 'storage' in navigator && typeof navigator.storage.persist === 'function' ? await navigator.storage.persist().catch(() => false) : null;
    pintar(persistente);
  }

  /**
   * Recorre la cola por turnos (Figura 3, ADR-0024): cada turno es una palabra en una etapa. La guía
   * y el contorno devuelven la palabra unos turnos más atrás; el lienzo en blanco se califica y se
   * registra al terminar (Tabla 6, HU-05).
   */
  async function runSession(initial: StudySession, alTerminar?: () => Promise<void>): Promise<void> {
    // ADR-0041, regla 4: solo se espera si la cola tiene palabras de un nivel aún sin trazos.
    const niveles = new Set(initial.queue.flatMap((item) => { const w = wordsById().get(item.wordId); return w === undefined ? [] : [w.level]; }));
    await Promise.all([...niveles].map((level) => deps.trazosDe(level)));
    let session = startSession(initial.queue);
    // Pedido n.º 12: la X pregunta antes de salir y dice cuántas palabras faltan.
    const confirmarSalida = (): Promise<boolean> => {
      const n = remainingWords(session);
      return confirmar({
        titulo: es.sesion.salirTitulo,
        texto: n === 1 ? es.sesion.quedan.uno : format(es.sesion.quedan.varios, { n }),
        cancelar: es.sesion.continuarSesion,
        aceptar: es.sesion.guardarSalir,
      });
    };
    const startedAtMs = deps.clock.nowMs();
    // Pedido n.º 29 y ADR-0034: al pasar a segundo plano (Inicio, recientes, pantalla apagada) se
    // guarda la sesión, porque Android puede cerrar la app sin avisar. El mismo identificador
    // actualiza el registro si la sesión sigue.
    const sessionId = deps.ids.newId();
    const guardar = (): Promise<unknown> => closeSession(deps, session, startedAtMs, sessionId);
    const alOcultar = (): void => {
      if (document.visibilityState === 'hidden') {
        void guardar();
      }
    };
    document.addEventListener('visibilitychange', alOcultar);
    const terminar = async (): Promise<void> => {
      document.removeEventListener('visibilitychange', alOcultar);
      await guardar();
    };
    // ADR-0021: la palabra nueva se presenta en su primer turno.
    const presentadas = new Set<string>();
    for (let item = currentItem(session); item !== undefined; item = currentItem(session)) {
      const word = wordsById().get(item.wordId);
      if (word === undefined) {
        throw new Error(format(es.errores.palabraInexistente, { id: item.wordId }));
      }
      const presentar = item.kind === 'new' && !presentadas.has(word.id);
      presentadas.add(word.id);
      const result = await runTurn(word, item, sessionProgress(session), { presentar, confirmarSalida });
      if (result === 'salir') {
        // Tabla 9 y §3.4: salir a media sesión guarda lo terminado; la palabra en curso no cuenta.
        await terminar();
        await (alTerminar ?? showInicio)();
        return;
      }
      if (result === 'conocida') {
        await markKnownWord(deps, word.id);
        session = skipItem(session);
        continue;
      }
      if (item.helpStage !== 'lienzo') {
        // Revisión del ADR-0025 por el autor: si vio los trazos, la palabra vuelve en la misma etapa.
        session = result.vioTrazos ? repeatStage(session) : advanceStage(session);
        const alcanzada = nextStage(item.helpStage);
        if (!result.vioTrazos && item.kind === 'new' && alcanzada !== null) {
          // Pedido n.º 29 y ADR-0034: la etapa superada se guarda al instante.
          await recordStageReached(deps.progress, word.id, alcanzada);
        }
        continue;
      }
      const recorded = await recordWordOutcome(deps, {
        wordId: word.id,
        outcome: result.result.outcome,
        errorsByChar: result.result.errorsByChar,
        durationMs: result.durationMs,
      });
      const grade = recorded.grade ?? 'good';
      // Pedido n.º 9, HU-04 y RF-05: la calificación y la fecha del próximo repaso, hasta «Continuar».
      const proximo = nextReviewOf(recorded.card, deps.clock.nowMs(), (at) => deps.clock.utcOffsetMinutes(at));
      const detalle =
        grade === 'again'
          ? es.sesion.vuelve
          : format(es.sesion.proximo, { cuando: proximoTexto(proximo) });
      // El repaso ya está guardado: también cuenta si se sale desde la pantalla de cierre.
      const outcome = result.result.outcome;
      const clean = outcome.errors === 0 && outcome.hints === 0 && !outcome.dictionaryOpened && outcome.gaveUp !== true;
      session = completeItem(session, grade, recorded.card?.helpStage, clean);
      const continuar = result.pantalla.cerrar(detalle);
      mensajes.mostrar(mensajeDe(grade), { aviso: grade === 'again' });
      if (await continuar === 'salir') {
        await terminar();
        await (alTerminar ?? showInicio)();
        return;
      }
    }
    await terminar();
    if (alTerminar !== undefined) {
      // Figura 2: la práctica guiada del primer uso sigue con la sugerencia de instalar.
      await alTerminar();
      return;
    }
    const after = await prepareSession(deps);
    const summary = summarizeSession(session, after.nextDueMs);
    screen(
      summaryView({
        reviewed: summary.reviewed,
        newWords: summary.newWords,
        firstTryCorrect: summary.firstTryCorrect,
        nuevas: summary.newWordIds.flatMap((id) => wordsById().get(id) ?? []),
        proximo: cuando(summary.nextDueMs),
        onVolver: () => { void showInicio(); },
      }),
      null,
      () => { void showInicio(); },
    );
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
    const started = performance.now();
    mensajes.mostrar(null);
    const stage = item.helpStage;
    const evaluada = stage === 'lienzo';
    const resultados: CharacterResult[] = [];
    const piezas = piezasDe(word);
    const audio = await audioActivo(word);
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
          piezas.forEach((p, i) => { const modelo = modelos[i]; if (modelo !== undefined) { mountAnimated(modelo, p.character, p.data); } });
        }
        break;
      }
    }
    if (ultima === undefined) {
      throw new Error(format(es.errores.palabraInexistente, { id: word.id }));
    }
    return {
      result: wordOutcome(item.kind, word.characters, resultados),
      durationMs: Math.round(performance.now() - started),
      pantalla: ultima,
      vioTrazos: turno.vioTrazos,
    };
  }

  function presentacion(word: ContentWord, piezas: { character: string; data: CharacterStrokes }[], progreso: Progreso, salir: () => Promise<boolean>): Promise<'seguir' | 'salir' | 'conocida'> {
    return new Promise((resolve) => {
      // Pedido n.º 12 y ADR-0033: la X y el Atrás del sistema preguntan antes de salir.
      const pedirSalida = (): void => { void salir().then((si) => { if (si) { resolve('salir'); } }); };
      deps.atras.fijar(pedirSalida);
      const { view, modelos } = presentacionView({
        palabra: word,
        piezas,
        progreso,
        pasos: { total: PASOS_APRENDIZAJE, actual: 1, nombre: es.sesion.presentacion },
        onSalir: () => { pedirSalida(); },
        onYaMeLaSe: () => { void confirmar({ titulo: es.sesion.conocidaTitulo, texto: es.sesion.conocidaTexto, cancelar: es.sesion.continuarSesion, aceptar: es.sesion.yaMeLaSe }).then((si) => { if (si) { resolve('conocida'); } }); },
        onEmpezar: () => { resolve('seguir'); },
      });
      pintar(view);
      document.documentElement.dataset['vista'] = 'sesion';
      const animar = encadenar(piezas.map((p, i) => mountAnimated(modelos[i] ?? view, p.character, p.data)));
      if (document.documentElement.dataset['movimiento'] !== 'reducido' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        animar();
      }
      void audioActivo(word).then((audio) => { if (audio && view.isConnected) { decir(word); } });
    });
  }

  /** Muestra un diálogo modal y espera a que se cierre (con un botón o con Escape). */
  function abrirDialogo(d: HTMLDialogElement): Promise<void> {
    return new Promise((resolve) => {
      document.body.append(d);
      d.addEventListener('close', () => { d.remove(); resolve(); }, { once: true });
      d.showModal();
    });
  }

  /** HU de aprendizaje extra: el estudiante elige la cantidad y ve el aviso antes de empezar. */
  async function pedirPalabrasExtra(disponibles: number, sugeridas: number): Promise<number | null> {
    const idCantidad = 'mz-aprendizaje-extra-cantidad';
    const idAviso = 'mz-aprendizaje-extra-aviso';
    const idDisponibles = 'mz-aprendizaje-extra-disponibles';
    const entrada = h('input', {
      id: idCantidad,
      class: 'mz-aprendizaje-extra__cantidad',
      type: 'number',
      min: '1',
      max: String(disponibles),
      step: '1',
      value: String(Math.min(disponibles, Math.max(1, sugeridas))),
      required: true,
      autofocus: true,
      'aria-describedby': `${idAviso} ${idDisponibles}`,
    });
    let cantidad: number | null = null;
    const d = dialogo(
      { etiqueta: es.inicio.aprendizajeExtraTitulo },
      h('h2', { class: 'mz-dialogo__titulo' }, es.inicio.aprendizajeExtraTitulo),
      h('p', { id: idAviso, class: 'mz-t-cuerpo mz-aprendizaje-extra__aviso', role: 'note' }, es.inicio.aprendizajeExtraAviso),
    );
    const formulario = h('form', {
      class: 'mz-aprendizaje-extra',
      onsubmit: (evento: Event) => {
        evento.preventDefault();
        const valor = entrada.valueAsNumber;
        if (!entrada.checkValidity() || !Number.isSafeInteger(valor)) {
          entrada.reportValidity();
          return;
        }
        cantidad = valor;
        d.close();
      },
    });
    formulario.append(
      h('label', { class: 'mz-aprendizaje-extra__etiqueta', for: idCantidad }, es.inicio.aprendizajeExtraPregunta),
      entrada,
      h('p', { id: idDisponibles, class: 'mz-ayuda mz-aprendizaje-extra__disponibles' }, format(es.inicio.aprendizajeExtraDisponibles, { n: disponibles })),
      h('div', { class: 'mz-dialogo__acciones' },
        boton({ texto: es.comun.cancelar, variante: 'secundario', onClick: () => { d.close(); } }),
        h('button', { type: 'submit', class: 'mz-boton mz-boton--primario' }, es.inicio.aprendizajeExtraIniciar),
      ),
    );
    d.append(formulario);
    await abrirDialogo(d);
    return cantidad;
  }

  async function ventanaTrazos(word: ContentWord, piezas: readonly { character: string; data: CharacterStrokes }[]): Promise<void> {
    const modelos = piezas.map(() => h('div', { class: 'mz-lienzo mz-lienzo--modelo' }));
    let animar = (): void => undefined;
    const d = dialogo(
      { etiqueta: format(es.sesion.trazosDe, { palabra: word.simplified }) },
      h('h2', { class: 'mz-dialogo__titulo' }, format(es.sesion.trazosDe, { palabra: word.simplified })),
      h('div', { class: 'mz-presentacion__modelos', role: 'img', 'aria-label': word.simplified, lang: 'zh-Hans' }, ...modelos),
      tarjeta({ rotulo: es.sesion.ordenTrazos }, ordenDeTrazos(piezas)),
      h('div', { class: 'mz-dialogo__acciones' },
        boton({ texto: es.sesion.repetir, variante: 'secundario', onClick: () => { animar(); } }),
        boton({ texto: es.sesion.cerrar, variante: 'primario', onClick: () => { d.close(); } })),
    );
    const cerrada = abrirDialogo(d);
    animar = encadenar(piezas.map((p, i) => mountAnimated(modelos[i] ?? d, p.character, p.data)));
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animar();
    }
    await cerrada;
  }

  /**
   * Diálogo de confirmación (ADR-0025): el botón que no hace nada tiene el foco inicial y Escape
   * cancela. Devuelve si se aceptó.
   */
  async function confirmar(t: { titulo: string; texto: string; cancelar: string; aceptar: string }): Promise<boolean> {
    let aceptado = false;
    const d = dialogo(
      { etiqueta: t.titulo },
      h('h2', { class: 'mz-dialogo__titulo' }, t.titulo),
      h('p', { class: 'mz-t-cuerpo' }, t.texto),
      h(
        'div',
        { class: 'mz-dialogo__acciones' },
        boton({ texto: t.cancelar, variante: 'secundario', onClick: () => { d.close(); } }),
        boton({ texto: t.aceptar, variante: 'primario', onClick: () => { aceptado = true; d.close(); } }),
      ),
    );
    await abrirDialogo(d);
    return aceptado;
  }

  /** Revisión del ADR-0025: en la guía y el contorno, ver los trazos se confirma cada vez. */
  function confirmarTrazos(): Promise<boolean> {
    return confirmar({ titulo: es.sesion.confirmarTrazosTitulo, texto: es.sesion.confirmarTrazosTexto, cancelar: es.sesion.seguirEscribiendo, aceptar: es.sesion.verTrazos });
  }

  /** ADR-0023, regla 4: en la etapa evaluada, abrir el diccionario se confirma cada vez. */
  function confirmarDiccionario(): Promise<boolean> {
    return confirmar({ titulo: es.sesion.confirmarTitulo, texto: es.sesion.confirmarTexto, cancelar: es.sesion.seguirEscribiendo, aceptar: es.sesion.abrirDiccionario });
  }

  /** Pedido n.º 8: la ficha se abre sobre el ejercicio, que sigue en el mismo trazo al volver. */
  async function fichaEnSesion(word: ContentWord): Promise<void> {
    await deps.trazosDe(word.level);
    const piezas = piezasDe(word);
    const card = await deps.progress.getCard(word.id);
    const retry = pendingRetries(await deps.progress.listReviewsForWord(word.id)).has(word.id);
    const audio = await audioActivo(word);
    const { view, modelos } = fichaSesionView({
      palabra: word,
      piezas,
      proximo: nextReviewOf(card, deps.clock.nowMs(), (at) => deps.clock.utcOffsetMinutes(at), retry),
      relacionadas: word.characters.length === 1 ? wordsContaining([...wordsById().values()], word.simplified, word.id).slice(0, 6) : [],
      ...(audio ? { onEscuchar: () => { decir(word); } } : {}),
      onVerTrazos: () => { void ventanaTrazos(word, piezas); },
      onVolver: () => { d.close(); },
      onAbrir: (id) => { const otra = wordsById().get(id); if (otra !== undefined) { void fichaEnSesion(otra); } },
    });
    const d = dialogo({ etiqueta: format(es.sesion.fichaDe, { palabra: word.simplified }) }, view);
    const cerrada = abrirDialogo(d);
    piezas.forEach((p, i) => { mountAnimated(modelos[i] ?? view, p.character, p.data); });
    await cerrada;
  }

  function quizStep(p: {
    word: ContentWord;
    item: SessionItem;
    stage: Stage;
    pieza: { character: string; data: CharacterStrokes };
    index: number;
    progreso: Progreso;
    pasos: { total: number; actual: number; nombre: string };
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
      deps.atras.fijar(pedirSalida);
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
        onAudio: () => { decir(p.word); },
        onNoLaSe: () => { acciones.noLaSe(); },
      });
      pintar(pantalla.view);
      document.documentElement.dataset['vista'] = 'sesion';
      if (p.audio && p.autoAudio) {
        decir(p.word);
      }
      mensajes.mostrar(null);
      // ADR-0022: el mensaje se aparta de las herramientas del lienzo.
      mensajes.apartarDe(pantalla.herramientas);
      const handle = startQuiz(pantalla.lienzo, p.pieza.character, p.pieza.data, {
        stage: p.stage,
        evaluated: p.evaluada,
        grid: 'tian',
      });
      const confirmar = herramientas.some((t) => t.tool === 'diccionario' && t.confirm);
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
          if (confirmar && !(await confirmarDiccionario())) {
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
          mensajes.mostrar(p.turno.vioTrazos ? es.sesion.etapaRepetida : mensajeDe(grade), { aviso: grade === 'again' });
          await new Promise((espera) => setTimeout(espera, PAUSA_CARACTER_MS));
        }
        resolve({ result: r, pantalla });
      });
    });
  }

  void showInicio();
}
