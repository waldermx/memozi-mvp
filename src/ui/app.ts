import { addedWords, addToStudy, prepareSession, type StudyDeps } from '../application/study';
import { groupByLesson } from '../domain/lessons';
import type { ContentCatalog, ContentWord, ProgressRepository, StrokeSource } from '../application/ports';
import { dailyReviews, heatmapOf, levelBreakdown, reviewForecast, streakOf, studyTotals } from '../domain/progress-stats';
import { pendingRetries } from '../domain/queue';
import { changeSetting, DEFAULT_SETTINGS, newWordsPerDay, resetSettings, type HskLevel, type SettingField, type Settings, type SettingValues } from '../domain/settings';
import { mountAnimated, startQuiz } from './escritura/hanzi-writer-quiz';
import { matchesQuery, searchRank } from '../domain/search';
import { filterDictionary, nextReviewOf, wordStatusOf, wordsContaining, type WordStatus } from '../domain/word-status';
import type { CardState } from '../domain/card';
import { es } from '../i18n/es';
import { format } from '../i18n/format';
import type { Atras } from './atras';
import type { AbrirArchivo, GuardarArchivo } from './respaldo';
import type { Pronunciacion } from './audio';
import type { Instalacion } from './instalacion';
import { contenidoDiccionario, diccionarioView, fichaView, type Filtros } from './diccionario';
import { montarMensajes } from './mensajes';
import { acercaView, avancesVacioView, avancesView, ajustesView, cuentaView, homeView } from './views';
import { crearApariencia } from './controladores/apariencia';
import { crearBienvenida } from './controladores/bienvenida';
import { crearAudioDePalabra, crearIndicePalabras, piezasDe, textoCuando, type Pieza } from './controladores/contexto';
import { confirmar, pedirPalabrasExtra, ventanaTrazos } from './controladores/dialogos';
import { crearPantalla } from './controladores/navegacion';
import { crearRespaldo, ERRORES_RESPALDO, MENSAJE_MS } from './controladores/respaldo';
import { crearSesion } from './controladores/sesion';

/**
 * Controlador de la interfaz: compone los controladores (navegación, sesión, respaldo, bienvenida y
 * diálogos, en src/ui/controladores; H-13 y ADR-0052) y dirige las pantallas de las cuatro pestañas.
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
  /** ADR-0036: grabación de audio-cmn, o la voz local del sistema (ADR-0029). */
  readonly pronunciacion: Pronunciacion;
}

/** El sistema pide reducir el movimiento (WCAG 2.3.3). */
const movimientoReducido = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startApp(root: HTMLElement, deps: AppDeps): void {
  const raiz = document.documentElement;
  const palabras = crearIndicePalabras(deps.catalog);
  const wordsById = (): ReadonlyMap<string, ContentWord> => palabras.porId();
  // ADR-0022: la región de mensajes se monta una sola vez, fuera de #app, que se repinta entero.
  const mensajes = montarMensajes();
  const audio = crearAudioDePalabra({ pronunciacion: deps.pronunciacion, progress: deps.progress });
  const apariencia = crearApariencia({ progress: deps.progress, raiz, oscuro: window.matchMedia('(prefers-color-scheme: dark)') });
  const applyStoredSettings = (): Promise<Settings> => apariencia.aplicarGuardados();
  const pantalla = crearPantalla({
    root,
    raiz,
    atras: deps.atras,
    mensajes,
    destinos: {
      inicio: () => { void showInicio(); },
      diccionario: () => { void showDiccionario(); },
      avances: () => { void showAvances(); },
      cuenta: () => { void showCuenta(); },
    },
    subir: () => { window.scrollTo(0, 0); },
  });
  const screen = pantalla.mostrar;
  const cuando = (ms: number | null): string | null => textoCuando(deps.clock, ms);
  const piezas = (word: ContentWord): Pieza[] => piezasDe(deps.characterData, word);
  const trazosEnVentana = (word: ContentWord, p: readonly Pieza[]): Promise<void> => ventanaTrazos(word, p, mountAnimated, !movimientoReducido());
  const respaldo = crearRespaldo({
    progress: deps.progress,
    scheduler: deps.scheduler,
    clock: deps.clock,
    guardarArchivo: deps.guardarArchivo,
    abrirArchivo: deps.abrirArchivo,
    mensajes,
  });
  const sesion = crearSesion({
    study: deps,
    trazosDe: deps.trazosDe,
    atras: deps.atras,
    palabras,
    piezasDe: piezas,
    audio,
    mensajes,
    pantalla,
    raiz,
    montar: mountAnimated,
    iniciarQuiz: startQuiz,
    confirmar,
    ventanaTrazos: trazosEnVentana,
    movimientoReducido,
    cuando,
    ahoraMs: () => performance.now(),
    esperar: (ms) => new Promise((listo) => setTimeout(listo, ms)),
    documento: document,
    alInicio: showInicio,
  });
  const bienvenida = crearBienvenida({
    progress: deps.progress,
    clock: deps.clock,
    raiz,
    atras: deps.atras,
    pantalla,
    apariencia,
    characterData: deps.characterData,
    montar: mountAnimated,
    respaldo,
    mensajes,
    instalacion: deps.instalacion,
    pedirPersistencia: async () => ('storage' in navigator && typeof navigator.storage.persist === 'function' ? navigator.storage.persist().catch(() => false) : null),
    correrSesion: (session, alTerminar) => sesion.correr(session, alTerminar),
    alInicio: showInicio,
  });

  async function showInicio(): Promise<void> {
    const stored = await deps.progress.getSettings();
    const reviews = await deps.progress.listReviews();
    if (stored === undefined && reviews.length === 0) {
      bienvenida.mostrar(1);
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
        onEmpezar: () => { void sesion.correr(session); },
        // ADR-0050: el aprendizaje extra pide una cantidad y advierte sobre los repasos que generará.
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
            await sesion.correr(extra.session);
          })();
        },
        respaldo: (await respaldo.pendiente(reviews)) ? { onExportar: () => { void respaldo.exportar(showInicio); } } : null,
        primeraVez: reviews.length === 0,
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
    // ADR-0042: los niveles en práctica se agregan y se quitan desde aquí, nivel por nivel.
    let practica = ((await deps.progress.getSettings()) ?? DEFAULT_SETTINGS).practiceLevels;
    const alternarNivel = (nivel: number): void => {
      void (async () => {
        const actual = (await deps.progress.getSettings()) ?? DEFAULT_SETTINGS;
        const estaba = actual.practiceLevels.includes(nivel as HskLevel);
        const siguiente = (estaba ? actual.practiceLevels.filter((n) => n !== nivel) : [...actual.practiceLevels, nivel as HskLevel]).sort((a, b) => a - b);
        await deps.progress.saveSettings(changeSetting(actual, 'practiceLevels', siguiente, deps.clock.nowMs()));
        practica = siguiente;
        repintar();
        // El foco vuelve al botón del mismo nivel, que ahora dice lo contrario.
        const nombre = format(estaba ? es.diccionario.agregarNivel : es.diccionario.quitarNivel, { n: nivel });
        [...resultados.querySelectorAll('button')].find((b) => b.textContent === nombre)?.focus();
        mensajes.mostrar(format(estaba ? es.diccionario.nivelQuitado : es.diccionario.nivelAgregado, { n: nivel }), { duracionMs: MENSAJE_MS });
      })();
    };
    const statusOf = (id: string): WordStatus => wordStatusOf(cards.get(id));
    const repintar = (): void => {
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
      niveles: palabras.niveles(),
      onFiltroNivel: (n) => { filtros = { ...filtros, niveles: alternar(filtros.niveles, n) }; repintarTodo(); },
      onFiltroEstado: (e) => { filtros = { ...filtros, estados: alternar(filtros.estados, e) }; repintarTodo(); },
      onBuscar: (texto) => { busqueda = texto; repintar(); },
    });
    repintar();
    screen(view, 'diccionario');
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
    const partes = piezas(word);
    const conAudio = await audio.activo(word);
    const agregada = (await addedWords(deps.progress)).includes(id);
    const relacionadas = word.characters.length === 1 ? wordsContaining([...wordsById().values()], word.simplified, word.id).slice(0, 6) : [];
    const { view, modelos } = fichaView({
      palabra: word,
      piezas: partes,
      estado: wordStatusOf(card),
      proximo: nextReviewOf(card, deps.clock.nowMs(), (at) => deps.clock.utcOffsetMinutes(at), retry),
      relacionadas,
      onVolver: () => { void showDiccionario(); },
      onVerTrazos: () => { void trazosEnVentana(word, partes); },
      onPracticar: () => { void sesion.practicar(word).then(() => showFicha(word.id)); },
      onAbrir: (otra) => { void showFicha(otra); },
      ...(conAudio ? { onEscuchar: () => { audio.decir(word); } } : {}),
      // Tabla 7 y ADR-0032: solo una palabra sin empezar se agrega a mi estudio.
      estudio: card !== undefined ? null : agregada ? 'agregada' : 'agregar',
      onAgregar: () => { void addToStudy(deps.progress, id).then(() => showFicha(id)); },
    });
    screen(view, 'diccionario', () => { void showDiccionario(); });
    // Pedido n.º 1: los caracteres de la palabra se animan uno por uno.
    partes.forEach((p, i) => { mountAnimated(modelos[i] ?? view, p.character, p.data); });
  }

  /** HU-09, RF-11 y ADR-0031: Penpot «Avances» y, sin repasos, «Avances · sin datos». */
  async function showAvances(): Promise<void> {
    const reviews = await deps.progress.listReviews();
    if (reviews.length === 0) {
      screen(avancesVacioView({ onEmpezar: () => { void prepareSession(deps).then((p) => sesion.correr(p.session)); } }), 'avances');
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

  /** Penpot «Cuenta»: respaldo, ajustes y licencias (Figura 1; sin plan de pago, ADR-0053). */
  async function showCuenta(mensaje: { texto: string; error: boolean } | null = null): Promise<void> {
    const antiguo = await respaldo.pendiente(await deps.progress.listReviews());
    screen(
      cuentaView({
        avisoRespaldo: antiguo,
        onExportar: () => { void respaldo.exportar(() => showCuenta()); },
        importar: respaldo.origenImportar(importarArchivo),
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

  async function importarArchivo(texto: string): Promise<void> {
    const resultado = await respaldo.importar(texto);
    if (resultado.ok) {
      await applyStoredSettings();
      await showCuenta({ texto: format(es.respaldo.importado, { n: resultado.added }), error: false });
    } else {
      await showCuenta({ texto: ERRORES_RESPALDO[resultado.error], error: true });
    }
  }

  void showInicio();
}
