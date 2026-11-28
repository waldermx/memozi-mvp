/**
 * Convierte pinyin con tildes en sílabas con número de tono, como las escribe
 * CC-CEDICT: «bù kè qi» → ['bu4', 'ke4', 'qi5']. La sílaba sin tilde es neutra (5).
 */

const TONE_MARKS: Readonly<Record<string, readonly [string, number]>> = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4],
  ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4],
  ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4],
  ǖ: ['v', 1], ǘ: ['v', 2], ǚ: ['v', 3], ǜ: ['v', 4],
  ü: ['v', 0],
};

export function toneNumbered(pinyin: string): string[] {
  return pinyin
    .trim()
    .split(/\s+/)
    .map((syllable) => {
      let tone = 5;
      let base = '';
      for (const ch of syllable.toLowerCase()) {
        const mark = TONE_MARKS[ch];
        if (mark === undefined) {
          base += ch;
        } else {
          base += mark[0];
          if (mark[1] !== 0) {
            tone = mark[1];
          }
        }
      }
      return `${base}${tone}`;
    });
}
