import type { HskLevel } from '../domain/levels';
import type { CardState, ScheduleState } from '../domain/card';
import type { Grade } from '../domain/grading';
import type { Review } from '../domain/review';
import type { SessionRecord } from '../domain/session-record';
import type { Settings } from '../domain/settings';

/** Puerto del planificador (FSRS). El adaptador vive en src/adapters. */
export interface Scheduler {
  initialState(wordId: string, nowMs: number): ScheduleState;
  schedule(state: ScheduleState, grade: Grade, nowMs: number): ScheduleState;
}

/** Puerto de reloj: permite probar el núcleo con tiempo controlado. */
export interface Clock {
  nowMs(): number;
  /** Desfase local respecto de UTC, en minutos, en el instante dado. */
  utcOffsetMinutes(atMs: number): number;
}

/** Puerto de identificadores únicos para los repasos (UUID en producción). */
export interface IdGenerator {
  newId(): string;
}

/** Palabra del contenido, de solo lectura (Tabla 9). */
export interface ContentWord {
  readonly id: string;
  readonly number: number;
  /** Nivel HSK (RF-15 y ADR-0037). */
  readonly level: HskLevel;
  /** Lección dentro del nivel. */
  readonly lesson: number;
  /** ADR-0038: título del tema de la lección («Saludos y disculpas»). */
  readonly lessonTitle?: string;
  readonly simplified: string;
  readonly pinyin: string;
  readonly characters: readonly string[];
  readonly definition: string;
  /**
   * ADR-0051 y N-05 de la revisión del 2026-12-03: la definición es un borrador escrito con IA,
   * pendiente de revisión humana (HSK 2 a 6). La ficha lo dice junto a la definición.
   */
  readonly definitionDraft?: true;
  /** ADR-0036: grabación de audio-cmn, como ruta dentro del paquete del nivel («audio/12.mp3»). */
  readonly audio?: string;
}

/** Puerto del contenido: palabras en orden de lección. */
export interface ContentCatalog {
  words(): readonly ContentWord[];
}

/**
 * Trazos de un carácter (Tabla 9, Carácter): contornos y líneas medias de Make Me a Hanzi.
 * El lienzo los recibe por este puerto para no saber de dónde vienen (RNF-05: del paquete local).
 */
export interface CharacterStrokes {
  readonly strokes: string[];
  readonly medians: number[][][];
  readonly radical?: string;
  /** ADR-0039: significado del radical en español. */
  readonly radicalMeaning?: string;
  /** ADR-0048: significado del carácter solo, en español. */
  readonly meaning?: string;
  /** ADR-0039: origen del carácter (Make Me a Hanzi, pista traducida). */
  readonly etymology?: Etymology;
}

/** ADR-0039: tipo y pista de la etimología; en los pictofonéticos, la parte semántica y la fonética. */
export interface Etymology {
  readonly type: 'pictographic' | 'ideographic' | 'pictophonetic';
  readonly hint: string;
  readonly semantic?: string;
  readonly phonetic?: string;
}

/** Puerto de trazos: devuelve undefined si el paquete no trae el carácter. */
export type StrokeSource = (character: string) => CharacterStrokes | undefined;

/**
 * ADR-0032: «agregadas» es la lista de palabras agregadas a mi estudio (JSON). ADR-0045:
 * «schedulerVersion» es la versión del planificador con la que se calcularon las tarjetas guardadas.
 */
export type MetaKey = 'deviceId' | 'lastBackupMs' | 'agregadas' | 'etapas' | 'schedulerVersion';

/**
 * RNF-06: cambios en varios almacenes que se guardan todos o ninguno (ADR-0016 e importación de un
 * respaldo; ADR-0045 y recálculo de las tarjetas al cambiar el planificador).
 */
export interface AtomicChange {
  /** Repasos que se agregan si no existen (idempotencia por identificador, ADR-0004). */
  readonly reviews?: readonly Review[];
  readonly cards?: readonly CardState[];
  readonly settings?: Settings;
  readonly meta?: readonly (readonly [MetaKey, string])[];
}

/** Puerto del progreso guardado en el dispositivo (ADR-0001, ADR-0004). */
export interface ProgressRepository {
  /** Agrega repasos que no existan todavía. Devuelve cuántos se agregaron. */
  appendReviews(reviews: readonly Review[]): Promise<number>;
  listReviews(): Promise<Review[]>;
  /** Repasos de una palabra, ordenados por fecha (para recalcular solo esa tarjeta). */
  listReviewsForWord(wordId: string): Promise<Review[]>;
  /**
   * HU-05 y RNF-06: guarda el repaso y la tarjeta recalculada en una sola operación atómica.
   * Si algo falla, no queda ninguno de los dos: un cierre forzado pierde, a lo sumo, la palabra.
   */
  recordReview(review: Review, card: CardState): Promise<void>;
  /** Escribe todo el cambio en una sola transacción. Devuelve cuántos repasos se agregaron. */
  writeAtomically(change: AtomicChange): Promise<number>;
  getCard(wordId: string): Promise<CardState | undefined>;
  listCards(): Promise<CardState[]>;
  putCard(card: CardState): Promise<void>;
  /** Tabla 9, Sesión: para el resumen y los avances. */
  saveSession(record: SessionRecord): Promise<void>;
  listSessions(): Promise<SessionRecord[]>;
  /**
   * Datos propios del dispositivo que no son progreso: identificador del dispositivo (Tabla 9,
   * Repaso) y fecha del último respaldo (Tabla 7). Viven en IndexedDB junto al progreso.
   */
  getMeta(key: MetaKey): Promise<string | undefined>;
  setMeta(key: MetaKey, value: string): Promise<void>;
  getSettings(): Promise<Settings | undefined>;
  saveSettings(settings: Settings): Promise<void>;
}
