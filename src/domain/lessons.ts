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
