export interface LessonGroup<W> {
  readonly level: number;
  readonly lesson: number;
  readonly words: readonly W[];
}

export function groupByLesson<W extends { readonly level: number; readonly lesson: number }>(_words: readonly W[]): LessonGroup<W>[] {
  return [];
}
