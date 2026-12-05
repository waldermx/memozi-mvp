// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTsFsrsScheduler } from '../../../../src/adapters/scheduling/ts-fsrs-scheduler';
import type { ContentWord } from '../../../../src/application/ports';
import type { StudyDeps } from '../../../../src/application/study';
import { startSession } from '../../../../src/domain/session';
import { es } from '../../../../src/i18n/es';
import { crearIndicePalabras, piezasDe } from '../../../../src/ui/controladores/contexto';
import type { Confirmacion } from '../../../../src/ui/controladores/dialogos';
import type { Pantalla } from '../../../../src/ui/controladores/navegacion';
import { crearSesion, PAUSA_CARACTER_MS, type IniciarQuiz } from '../../../../src/ui/controladores/sesion';
import type { QuizResult } from '../../../../src/ui/escritura/hanzi-writer-quiz';
import { MemoryProgress } from '../../../fakes/memory-progress';
import { botonCon, esperarPromesas, montarFalso, palabra, prepararDom, TRAZOS } from './ayudas';

// Figura 3, Tabla 6, HU-04 y HU-05 (H-13 y ADR-0052): la sesión por turnos con un lienzo falso.
const NOW = Date.parse('2026-12-04T18:00:00.000Z');
const LIMPIO: QuizResult = { mistakes: 0, hints: 0, dictionaryOpened: false };

function montar(p: { palabras?: ContentWord[]; respuestas?: QuizResult[]; aceptar?: boolean } = {}) {
  const palabras = p.palabras ?? [palabra('爱', { definition: 'amar' })];
  const progress = new MemoryProgress();
  let seq = 0;
  const study: StudyDeps = {
    progress,
    scheduler: createTsFsrsScheduler(),
    clock: { nowMs: () => NOW, utcOffsetMinutes: () => -360 },
    ids: { newId: () => `id-${String(++seq)}` },
    catalog: { words: () => palabras },
    deviceId: 'dispositivo',
    schedulerVersion: 'fsrs-6@r0.85',
  };
  const root = document.createElement('main');
  document.body.append(root);
  const resumenes: HTMLElement[] = [];
  const pantalla: Pantalla = { pintar: (...n) => { root.replaceChildren(...n); }, mostrar: (c) => { resumenes.push(c); root.replaceChildren(c); } };
  const respuestas = [...(p.respuestas ?? [])];
  const quizzes: { character: string; stage: string }[] = [];
  const iniciarQuiz: IniciarQuiz = (_c, character, _d, options) => {
    quizzes.push({ character, stage: options.stage });
    return {
      done: Promise.resolve(respuestas.shift() ?? LIMPIO),
      animateOrder: vi.fn(),
      hint: vi.fn(),
      dictionary: vi.fn(),
      giveUp: vi.fn(),
    };
  };
  const preguntas: Confirmacion[] = [];
  const mostrar = vi.fn();
  const alInicio = vi.fn(() => Promise.resolve());
  const fijar = vi.fn();
  const esperar = vi.fn(() => Promise.resolve());
  const sesion = crearSesion({
    study,
    trazosDe: () => Promise.resolve(),
    atras: { fijar },
    palabras: crearIndicePalabras(study.catalog),
    piezasDe: (w) => piezasDe(() => TRAZOS, w),
    audio: { activo: () => Promise.resolve(false), decir: vi.fn() },
    mensajes: { mostrar, apartarDe: vi.fn() },
    pantalla,
    raiz: document.documentElement,
    montar: montarFalso().montar,
    iniciarQuiz,
    confirmar: (t) => { preguntas.push(t); return Promise.resolve(p.aceptar ?? true); },
    ventanaTrazos: () => Promise.resolve(),
    movimientoReducido: () => true,
    cuando: () => null,
    ahoraMs: () => 0,
    esperar,
    documento: document,
    alInicio,
  });
  return { sesion, progress, root, resumenes, quizzes, preguntas, mostrar, alInicio, fijar, esperar };
}

async function continuar(root: HTMLElement): Promise<void> {
  await esperarPromesas();
  botonCon(root, es.sesion.continuar).click();
  await esperarPromesas();
}

describe('sesión de repaso (HU-04 y HU-05)', () => {
  beforeEach(prepararDom);

  it('un carácter sin errores se registra, dice la nota y espera «Continuar» antes del resumen', async () => {
    const m = montar();
    const fin = m.sesion.correr(startSession([{ wordId: '爱', kind: 'review', helpStage: 'lienzo' }]));
    await esperarPromesas();
    expect(m.quizzes).toEqual([{ character: '爱', stage: 'lienzo' }]);
    expect(document.documentElement.dataset['vista']).toBe('sesion');
    expect([...m.progress.reviews.values()].map((r) => r.wordId)).toEqual(['爱']);
    expect(m.mostrar).toHaveBeenCalledWith(es.sesion.nota.easy, { aviso: false });
    expect(m.resumenes).toHaveLength(0);
    await continuar(m.root);
    await fin;
    expect(m.resumenes).toHaveLength(1);
    // Pedido n.º 29 y ADR-0034: al terminar se guarda el registro de la sesión.
    expect(m.progress.writes).toContain('recordReview');
    expect(m.alInicio).not.toHaveBeenCalled();
  });

  it('ADR-0044: «No me lo sé» califica «otra vez» y la palabra vuelve en la sesión', async () => {
    const m = montar({ respuestas: [{ ...LIMPIO, gaveUp: true }] });
    void m.sesion.correr(startSession([{ wordId: '爱', kind: 'review', helpStage: 'lienzo' }]));
    await esperarPromesas();
    expect([...m.progress.reviews.values()][0]?.grade).toBe('again');
    expect(m.mostrar).toHaveBeenCalledWith(es.sesion.nota.again, { aviso: true });
    await continuar(m.root);
    expect(m.quizzes).toHaveLength(2);
  });

  it('pedido n.º 9: entre caracteres de una misma palabra se pausa; en el último no', async () => {
    const m = montar({ palabras: [palabra('爸爸')] });
    void m.sesion.correr(startSession([{ wordId: '爸爸', kind: 'review', helpStage: 'lienzo' }]));
    await esperarPromesas();
    expect(m.quizzes.map((q) => q.character)).toEqual(['爸', '爸']);
    expect(m.esperar).toHaveBeenCalledTimes(1);
    expect(m.esperar).toHaveBeenCalledWith(PAUSA_CARACTER_MS);
  });
});

describe('palabra nueva (ADR-0021 y ADR-0046)', () => {
  beforeEach(prepararDom);

  it('empieza con la presentación y, tras «Empezar a trazar», pasa a la guía', async () => {
    const m = montar();
    void m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]));
    await esperarPromesas();
    expect(m.root.textContent).toContain('amar');
    expect(m.quizzes).toEqual([]);
    botonCon(m.root, es.sesion.empezarTrazar).click();
    await esperarPromesas();
    expect(m.quizzes[0]).toEqual({ character: '爱', stage: 'guia' });
  });

  it('«Ya me lo sé», confirmado, marca la palabra como conocida sin escribirla', async () => {
    const m = montar();
    const fin = m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]));
    await esperarPromesas();
    botonCon(m.root, es.sesion.yaMeLaSe).click();
    await fin;
    expect(m.preguntas[0]?.titulo).toBe(es.sesion.conocidaTitulo);
    expect(m.quizzes).toEqual([]);
    expect(m.progress.cards.get('爱')).toBeDefined();
    expect(m.resumenes).toHaveLength(1);
  });
});

describe('salir a media sesión (pedido n.º 12, Tabla 9 y ADR-0033)', () => {
  beforeEach(prepararDom);

  it('la X pregunta cuántas palabras faltan; si se acepta, guarda y vuelve a Inicio', async () => {
    const m = montar();
    const fin = m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]));
    await esperarPromesas();
    botonCon(m.root, es.sesion.salir).click();
    await fin;
    expect(m.preguntas[0]?.texto).toBe(es.sesion.quedan.uno);
    expect(m.alInicio).toHaveBeenCalledOnce();
  });

  it('el Atrás del sistema hace lo mismo que la X', async () => {
    const m = montar();
    const fin = m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]));
    await esperarPromesas();
    const atras = m.fijar.mock.lastCall?.[0] as (() => void) | undefined;
    atras?.();
    await fin;
    expect(m.alInicio).toHaveBeenCalledOnce();
  });

  it('si no se acepta, la sesión sigue', async () => {
    const m = montar({ aceptar: false });
    void m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]));
    await esperarPromesas();
    botonCon(m.root, es.sesion.salir).click();
    await esperarPromesas();
    expect(m.alInicio).not.toHaveBeenCalled();
    expect(m.root.textContent).toContain(es.sesion.empezarTrazar);
  });

  it('con «alTerminar» (primer uso), salir sigue a la sugerencia de instalar en vez de Inicio', async () => {
    const m = montar();
    const alTerminar = vi.fn(() => Promise.resolve());
    const fin = m.sesion.correr(startSession([{ wordId: '爱', kind: 'new' }]), alTerminar);
    await esperarPromesas();
    botonCon(m.root, es.sesion.salir).click();
    await fin;
    expect(alTerminar).toHaveBeenCalledOnce();
    expect(m.alInicio).not.toHaveBeenCalled();
  });
});

describe('practicar desde la ficha (ADR-0015)', () => {
  beforeEach(prepararDom);

  it('es un turno en el lienzo que no registra repasos', async () => {
    const m = montar();
    await m.sesion.practicar(palabra('爱'));
    expect(m.quizzes).toEqual([{ character: '爱', stage: 'lienzo' }]);
    expect(m.progress.reviews.size).toBe(0);
  });
});
