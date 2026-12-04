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
 * ADR-0042: cola de palabras nuevas. Primero las que ya pasaron alguna etapa (ADR-0034), luego las
 * agregadas a mi estudio en el orden en que se agregaron (ADR-0032) y al final las de los niveles en
 * práctica, del nivel menor al mayor y por lección. Las que no están en el catálogo se ignoran.
 */
export function newWordQueue(p: {
  readonly words: readonly { readonly id: string; readonly level: number; readonly lesson: number }[];
  readonly levels: readonly number[];
  readonly added: readonly string[];
  readonly inProgress: readonly string[];
}): string[] {
  const inCatalog = new Set(p.words.map((w) => w.id));
  const fromLevels = p.words
    .map((w, i) => ({ w, i }))
    .filter(({ w }) => p.levels.includes(w.level))
    .sort((a, b) => a.w.level - b.w.level || a.w.lesson - b.w.lesson || a.i - b.i)
    .map(({ w }) => w.id);
  return [...new Set([...p.inProgress, ...p.added].filter((id) => inCatalog.has(id)).concat(fromLevels))];
}
