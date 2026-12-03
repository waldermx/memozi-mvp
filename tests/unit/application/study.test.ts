import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type Settings } from '../../../src/domain/settings';
import { markKnownWord, prepareSession, recordStageReached, recordWordOutcome, type StudyDeps } from '../../../src/application/study';
import type { CardState } from '../../../src/domain/card';
import type { ContentWord } from '../../../src/application/ports';
import { createTsFsrsScheduler } from '../../../src/adapters/scheduling/ts-fsrs-scheduler';
import { MemoryProgress } from '../../fakes/memory-progress';

// Casos de uso de estudio: preparan la cola desde el progreso y registran el
// resultado de una palabra como repaso inmutable (RF-02, RF-05, ADR-0004).
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const HOUR = 3_600_000;

const words: ContentWord[] = [
  { id: '爱', number: 1, level: 1, lesson: 1, simplified: '爱', pinyin: 'ài', characters: ['爱'], definition: 'amar' },
  { id: '八', number: 2, level: 1, lesson: 1, simplified: '八', pinyin: 'bā', characters: ['八'], definition: 'ocho' },
  { id: '爸爸', number: 3, level: 1, lesson: 1, simplified: '爸爸', pinyin: 'bà ba', characters: ['爸', '爸'], definition: 'papá' },
  { id: '听', number: 4, level: 1, lesson: 1, simplified: '听', pinyin: 'tīng', characters: ['听'], definition: 'escuchar' },
];

function makeDeps(progress = new MemoryProgress()): StudyDeps & { progress: MemoryProgress } {
  let seq = 0;
  return {
    progress,
    scheduler: createTsFsrsScheduler(),
    clock: { nowMs: () => NOW, utcOffsetMinutes: () => 0 },
    ids: { newId: () => `rev-${String(++seq)}` },
    catalog: { words: () => words },
    deviceId: 'dispositivo-1',
    schedulerVersion: 'fsrs-6',
  };
}

const dueCard: CardState = {
  wordId: '听',
  stage: 'review',
  stability: 3,
  difficulty: 5,
  dueMs: NOW - HOUR,
  lastReviewMs: NOW - 24 * HOUR,
  reps: 2,
  lapses: 0,
  scheduledDays: 1,
  learningSteps: 0,
  helpStage: 'lienzo',
};

describe('prepareSession', () => {
  it('pone primero el repaso vencido y después las palabras nuevas del ritmo estándar', async () => {
    const progress = new MemoryProgress();
    await progress.putCard(dueCard);
    const { session } = await prepareSession(makeDeps(progress));
    expect(session.queue.map((i) => `${i.wordId}:${i.kind}`)).toEqual(['听:review', '爱:new', '八:new', '爸爸:new']);
  });

  it('usa el ritmo guardado para limitar las palabras nuevas', async () => {
    const progress = new MemoryProgress();
    await progress.saveSettings({ ...DEFAULT_SETTINGS, pace: 'relajado' });
    const { session } = await prepareSession(makeDeps(progress));
    expect(session.queue.filter((i) => i.kind === 'new')).toHaveLength(4);
  });
});

// HU-03 y ADR-0026: el cupo de palabras nuevas es por día local; «Aprender caracteres nuevos»
// (Penpot, «Inicio · todo al día») permite elegir cuántas palabras adicionales estudiar.
describe('prepareSession con el cupo diario (ADR-0026)', () => {
  const doce: ContentWord[] = Array.from({ length: 12 }, (_, i) => ({
    id: `w${String(i + 1)}`, number: i + 1, level: 1, lesson: 1, simplified: `w${String(i + 1)}`, pinyin: 'x', characters: ['一'], definition: 'x',
  }));
  const repaso = (wordId: string, atMs: number) => ({
    id: `r-${wordId}-${String(atMs)}`, wordId, atMs, grade: 'good' as const, errorsByChar: {}, hints: 0, durationMs: 1, deviceId: 'd', schedulerVersion: 'fsrs-6',
  });
  async function preparar(reviews: { wordId: string; atMs: number }[], extraNewWords?: number) {
    const progress = new MemoryProgress();
    for (const r of reviews) {
      await progress.recordReview(repaso(r.wordId, r.atMs), { ...dueCard, wordId: r.wordId, dueMs: NOW + 48 * HOUR });
    }
    const deps = { ...makeDeps(progress), catalog: { words: () => doce } };
    return extraNewWords === undefined ? prepareSession(deps) : prepareSession(deps, { extraNewWords });
  }

  it('una segunda sesión del mismo día trae solo lo que falta del cupo (estándar: 10)', async () => {
    const { session, newLeftToday } = await preparar([{ wordId: 'w1', atMs: NOW - HOUR }, { wordId: 'w2', atMs: NOW - HOUR }, { wordId: 'w3', atMs: NOW - 2 * HOUR }]);
    expect(session.queue.map((i) => i.wordId)).toEqual(['w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10']);
    expect(newLeftToday).toBe(7);
  });

  it('las palabras empezadas ayer no descuentan del cupo de hoy', async () => {
    const { session } = await preparar([{ wordId: 'w1', atMs: NOW - 30 * HOUR }]);
    expect(session.queue).toHaveLength(10);
  });

  it('el aprendizaje extra respeta la cantidad elegida aunque el cupo de hoy esté cumplido', async () => {
    const hoy = Array.from({ length: 10 }, (_, i) => ({ wordId: `w${String(i + 1)}`, atMs: NOW - HOUR }));
    expect((await preparar(hoy)).session.queue).toEqual([]);
    const extra = await preparar(hoy, 1);
    expect(extra.session.queue.map((i) => i.wordId)).toEqual(['w11']);
    expect(extra.newAvailable).toBe(true);
    expect(extra.newAvailableCount).toBe(2);
  });

  it('rechaza una cantidad de aprendizaje extra que no sea un entero positivo', async () => {
    const progress = new MemoryProgress();
    const deps = { ...makeDeps(progress), catalog: { words: () => doce } };
    await expect(prepareSession(deps, { extraNewWords: 0 })).rejects.toThrow('extraNewWords debe ser un entero positivo');
  });
});

// ADR-0042: las nuevas salen de los niveles en práctica. El «nivel de ayuda» se quitó al revisar el
// ADR-0028 (decisión del autor, 2026-11-30): las nuevas empiezan siempre en la guía (ADR-0018).
describe('prepareSession con los niveles en práctica (ADR-0042)', () => {
  const mezcla: ContentWord[] = [
    { id: '爱', number: 1, level: 1, lesson: 1, simplified: '爱', pinyin: 'ài', characters: ['爱'], definition: 'amar' },
    { id: '吧', number: 1, level: 2, lesson: 1, simplified: '吧', pinyin: 'ba', characters: ['吧'], definition: 'partícula' },
    { id: '啊', number: 1, level: 3, lesson: 1, simplified: '啊', pinyin: 'a', characters: ['啊'], definition: 'ah' },
  ];

  it('las nuevas salen solo de los niveles en práctica y empiezan en la guía, aunque un ajuste viejo pida otra etapa', async () => {
    const progress = new MemoryProgress();
    // Alternativa descartada al revisar el ADR-0028: el nivel de ayuda guardado ya no cambia nada.
    await progress.saveSettings({ ...DEFAULT_SETTINGS, practiceLevels: [3, 2], initialHelp: 'contorno' } as Settings);
    const deps = { ...makeDeps(progress), catalog: { words: () => mezcla } };
    const { session, newAvailable } = await prepareSession(deps);
    expect(session.queue.map((i) => `${i.wordId}:${i.helpStage}`)).toEqual(['吧:guia', '啊:guia']);
    expect(newAvailable).toBe(true);
  });

  it('los repasos vencidos entran aunque su nivel no esté en práctica', async () => {
    const progress = new MemoryProgress();
    await progress.putCard({ ...dueCard, wordId: '爱' });
    await progress.saveSettings({ ...DEFAULT_SETTINGS, practiceLevels: [3] });
    const deps = { ...makeDeps(progress), catalog: { words: () => mezcla } };
    const { session } = await prepareSession(deps);
    expect(session.queue.map((i) => `${i.wordId}:${i.kind}`)).toEqual(['爱:review', '啊:new']);
  });

  it('sin niveles ni palabras agregadas no hay nuevas disponibles; una agregada sí entra', async () => {
    const progress = new MemoryProgress();
    await progress.saveSettings({ ...DEFAULT_SETTINGS, practiceLevels: [] });
    const deps = { ...makeDeps(progress), catalog: { words: () => mezcla } };
    const vacia = await prepareSession(deps);
    expect(vacia.session.queue).toEqual([]);
    expect(vacia.newAvailable).toBe(false);
    await progress.setMeta('agregadas', JSON.stringify(['吧']));
    const conAgregada = await prepareSession(deps);
    expect(conAgregada.session.queue.map((i) => i.wordId)).toEqual(['吧']);
  });
});

// Tabla 7 y ADR-0032: una palabra agregada desde la ficha es la primera nueva de la siguiente sesión.
describe('prepareSession con palabras agregadas (ADR-0032)', () => {
  it('pone primero las agregadas que todavía no se empezaron', async () => {
    const progress = new MemoryProgress();
    await progress.setMeta('agregadas', JSON.stringify(['听', '八']));
    await progress.putCard({ ...dueCard, wordId: '八', dueMs: NOW + 48 * HOUR });
    const { session } = await prepareSession(makeDeps(progress));
    expect(session.queue.map((i) => i.wordId)).toEqual(['听', '爱', '爸爸']);
  });

  it('una lista dañada en meta se ignora', async () => {
    const progress = new MemoryProgress();
    await progress.setMeta('agregadas', '{no es json');
    const { session } = await prepareSession(makeDeps(progress));
    expect(session.queue.map((i) => i.wordId)).toEqual(['爱', '八', '爸爸', '听']);
  });
});

// Tabla 14: cambio de día y zona horaria con reloj sustituto; Tabla 15, criterio 3.
describe('prepareSession en el cambio de día', () => {
  const MEXICO = (): number => -360;
  const mañana10 = Date.parse('2026-11-28T16:00:00.000Z'); // 10:00 del 28 en México
  const card28: CardState = { ...dueCard, dueMs: mañana10 };

  async function queueAt(isoUtc: string): Promise<string[]> {
    const progress = new MemoryProgress();
    await progress.putCard(card28);
    const deps = { ...makeDeps(progress), clock: { nowMs: () => Date.parse(isoUtc), utcOffsetMinutes: MEXICO } };
    const { session } = await prepareSession(deps);
    return session.queue.filter((i) => i.kind === 'review').map((i) => i.wordId);
  }

  it('a las 23:59 del día anterior la tarjeta todavía no se presenta', async () => {
    expect(await queueAt('2026-11-28T05:59:00.000Z')).toEqual([]);
  });

  it('a las 00:01 del día en que vence ya se presenta', async () => {
    expect(await queueAt('2026-11-28T06:01:00.000Z')).toEqual(['听']);
  });
});

describe('markKnownWord', () => {
  it('programa la palabra sin registrar un intento escrito y evita duplicados', async () => {
    const deps = makeDeps();
    await markKnownWord(deps, '八');
    await markKnownWord(deps, '八');
    const reviews = [...deps.progress.reviews.values()];
    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({ wordId: '八', grade: 'easy', origen: 'omitida' });
    expect(deps.progress.cards.get('八')?.dueMs).toBeGreaterThan(NOW);
    expect((await prepareSession(deps)).session.queue.some((item) => item.wordId === '八')).toBe(false);
  });
});

describe('recordWordOutcome', () => {
  it('guarda un repaso «bien» y recalcula la tarjeta con el planificador', async () => {
    const deps = makeDeps();
    const result = await recordWordOutcome(deps, {
      wordId: '爱',
      outcome: { kind: 'new', completed: true, errors: 0, maxErrorsPerChar: 0, hints: 0, dictionaryOpened: false },
      errorsByChar: {},
      durationMs: 9000,
    });
    expect(result.grade).toBe('easy');
    expect(deps.progress.reviews.size).toBe(1);
    expect(deps.progress.cards.get('爱')?.reps).toBe(1);
  });

  it('no registra nada si el estudiante salió antes de terminar la palabra', async () => {
    const deps = makeDeps();
    const result = await recordWordOutcome(deps, {
      wordId: '爱',
      outcome: { kind: 'new', completed: false, errors: 0, maxErrorsPerChar: 0, hints: 0, dictionaryOpened: false },
      errorsByChar: {},
      durationMs: 1000,
    });
    expect(result.grade).toBeNull();
    expect(deps.progress.reviews.size).toBe(0);
    expect(deps.progress.cards.size).toBe(0);
  });

  it('ADR-0023: cuatro errores en el carácter registran «difícil» con los errores por carácter', async () => {
    const deps = makeDeps();
    const result = await recordWordOutcome(deps, {
      wordId: '八',
      outcome: { kind: 'review', completed: true, errors: 4, maxErrorsPerChar: 4, hints: 1, dictionaryOpened: false },
      errorsByChar: { 八: 4 },
      durationMs: 5000,
    });
    expect(result.grade).toBe('hard');
    const [stored] = [...deps.progress.reviews.values()];
    expect(stored?.errorsByChar).toEqual({ 八: 4 });
    expect(stored?.grade).toBe('hard');
  });

  it('ADR-0023: cinco errores en el carácter registran «otra vez»', async () => {
    const deps = makeDeps();
    const result = await recordWordOutcome(deps, {
      wordId: '八',
      outcome: { kind: 'review', completed: true, errors: 5, maxErrorsPerChar: 5, hints: 1, dictionaryOpened: false },
      errorsByChar: { 八: 5 },
      durationMs: 5000,
    });
    expect(result.grade).toBe('again');
    expect([...deps.progress.reviews.values()][0]?.grade).toBe('again');
  });

  // HU-05: «Un cierre forzado pierde, a lo sumo, la palabra en curso». RNF-06.
  it('guarda el repaso y la tarjeta en una sola escritura atómica', async () => {
    const deps = makeDeps();
    await recordWordOutcome(deps, {
      wordId: '爱',
      outcome: { kind: 'new', completed: true, errors: 0, maxErrorsPerChar: 0, hints: 0, dictionaryOpened: false },
      errorsByChar: {},
      durationMs: 9000,
    });
    expect(deps.progress.writes).toEqual(['recordReview']);
  });

  // Espec. §4.3: la tarjeta se recalcula a partir de SUS repasos; leer todo el registro en cada
  // palabra crece con el historial y retrasa el paso a la siguiente.
  it('recalcula la tarjeta solo con los repasos de esa palabra', async () => {
    const progress = new MemoryProgress();
    progress.listReviews = () => Promise.reject(new Error('no debe leer el registro completo'));
    const deps = makeDeps(progress);
    const result = await recordWordOutcome(deps, {
      wordId: '八',
      outcome: { kind: 'new', completed: true, errors: 0, maxErrorsPerChar: 0, hints: 0, dictionaryOpened: false },
      errorsByChar: {},
      durationMs: 4000,
    });
    expect(result.card?.reps).toBe(1);
  });
});

// Pedido n.º 29 (decisión del autor) y ADR-0034: la etapa alcanzada por una palabra nueva se retoma.
describe('retomar la etapa alcanzada (pedido n.º 29, ADR-0034)', () => {
  const turnos = (queue: readonly { wordId: string; helpStage: string }[]): string[] => queue.map((i) => `${i.wordId}:${i.helpStage}`);

  it('una palabra que pasó la guía va primero entre las nuevas y empieza en el contorno', async () => {
    const progress = new MemoryProgress();
    await recordStageReached(progress, '爸爸', 'contorno');
    const { session } = await prepareSession(makeDeps(progress));
    expect(turnos(session.queue)).toEqual(['爸爸:contorno', '爱:guia', '八:guia', '听:guia']);
  });

  it('la etapa no retrocede, y no se aplica a una palabra que ya tiene tarjeta', async () => {
    const progress = new MemoryProgress();
    await recordStageReached(progress, '听', 'lienzo');
    await recordStageReached(progress, '听', 'contorno');
    await recordStageReached(progress, '八', 'contorno');
    await progress.putCard({ ...dueCard, wordId: '八', dueMs: NOW + 48 * HOUR });
    const { session } = await prepareSession(makeDeps(progress));
    expect(turnos(session.queue)).toEqual(['听:lienzo', '爱:guia', '爸爸:guia']);
  });
});
