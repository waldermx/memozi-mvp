/**
 * Lector de CC-CEDICT (CC BY-SA 4.0). Indexa cada entrada por forma simplificada
 * con sus lecturas en sílabas numeradas, normalizadas como en la fuente.
 */

export type CedictIndex = Map<string, string[][]>;

const LINE_RE = /^(\S+) (\S+) \[([^\]]+)\] \//;

export function normalizeCedictSyllable(raw: string): string {
  return raw.toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v').replace(/0$/, '5');
}

export function parseCedict(text: string): CedictIndex {
  const index: CedictIndex = new Map();
  for (const line of text.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') {
      continue;
    }
    const match = LINE_RE.exec(line);
    if (match === null) {
      continue;
    }
    const simplified = match[2];
    const bracket = match[3];
    if (simplified === undefined || bracket === undefined) {
      continue;
    }
    const reading = bracket.trim().split(/\s+/).map(normalizeCedictSyllable);
    const list = index.get(simplified) ?? [];
    list.push(reading);
    index.set(simplified, list);
  }
  return index;
}
