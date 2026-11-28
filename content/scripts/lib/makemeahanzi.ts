/**
 * Lectores de Make Me a Hanzi (graphics.txt: LGPL del Arphic PL; dictionary.txt:
 * LGPL 3). Cada línea es un objeto JSON.
 */

export interface GraphicsEntry {
  readonly strokes: readonly string[];
  readonly medians: readonly (readonly (readonly [number, number])[])[];
}

export interface DictionaryEntry {
  readonly radical: string | null;
}

function jsonLines(text: string): unknown[] {
  return text
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as unknown);
}

export function parseGraphics(text: string): Map<string, GraphicsEntry> {
  const map = new Map<string, GraphicsEntry>();
  for (const raw of jsonLines(text)) {
    const row = raw as { character: string; strokes: string[]; medians: [number, number][][] };
    map.set(row.character, { strokes: row.strokes, medians: row.medians });
  }
  return map;
}

export function parseDictionary(text: string): Map<string, DictionaryEntry> {
  const map = new Map<string, DictionaryEntry>();
  for (const raw of jsonLines(text)) {
    const row = raw as { character: string; radical?: string };
    map.set(row.character, { radical: row.radical ?? null });
  }
  return map;
}
