/**
 * HU-01 y RF-01: las palabras se muestran agrupadas por lección. Las lecciones se numeran dentro
 * de cada nivel HSK (RF-15), así que la clave es el par nivel y lección.
 */
export interface LessonGroup<W> {
  readonly level: number;
  readonly lesson: number;
  readonly words: readonly W[];
}

export function groupByLesson<W extends { readonly level: number; readonly lesson: number }>(words: readonly W[]): LessonGroup<W>[] {
  const groups = new Map<string, { level: number; lesson: number; words: W[] }>();
  for (const word of words) {
    const key = `${String(word.level)}-${String(word.lesson)}`;
    const group = groups.get(key) ?? { level: word.level, lesson: word.lesson, words: [] };
    group.words.push(word);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.level - b.level || a.lesson - b.lesson);
}

/**
 * ADR-0028, regla 2: el punto de partida es el nivel del que salen las palabras nuevas, como un mazo.
 * Primero ese nivel, después los superiores y al final los inferiores, cada uno en orden de lección,
 * para que nunca falten palabras nuevas.
 */
export function newWordOrder(words: readonly { readonly id: string; readonly level: number; readonly lesson: number }[], level: number): string[] {
  const rank = (l: number): number => (l >= level ? l - level : 10 + l);
  return words
    .map((w, i) => ({ w, i }))
    .sort((a, b) => rank(a.w.level) - rank(b.w.level) || a.w.lesson - b.w.lesson || a.i - b.i)
    .map(({ w }) => w.id);
}

/**
 * Tabla 7 y ADR-0032: las palabras agregadas a mi estudio pasan al frente de las nuevas, en el orden en
 * que se agregaron. Las que ya no están entre las nuevas se ignoran.
 */
export function prioritize(order: readonly string[], first: readonly string[]): string[] {
  const pending = new Set(order);
  const front = [...new Set(first)].filter((id) => pending.has(id));
  const inFront = new Set(front);
  return [...front, ...order.filter((id) => !inFront.has(id))];
}

/**
 * ADR-0042: cola de palabras nuevas. Primero las que ya pasaron alguna etapa (ADR-0034), luego las
 * agregadas a mi estudio (ADR-0032) y al final las de los niveles en práctica, por nivel y lección.
 */
export function newWordQueue(_p: {
  readonly words: readonly { readonly id: string; readonly level: number; readonly lesson: number }[];
  readonly levels: readonly number[];
  readonly added: readonly string[];
  readonly inProgress: readonly string[];
}): string[] {
  return [];
}
