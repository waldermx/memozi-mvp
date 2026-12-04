import type { ContentCatalog, StrokeSource } from '../../application/ports';
import { createCharacterLoader, type CharactersFile } from './character-loader';
import { catalogFromPackages, type PackageWordsFile } from './package-catalog';

/**
 * ADR-0041: catálogo de los seis niveles. Las palabras se cargan todas al arrancar; los trazos de
 * HSK 4 a 6 (10,6 MB) llegan después, en segundo plano (regla 4), y se agregan con `addCharacters`.
 */

export interface LevelCatalog extends ContentCatalog {
  readonly strokes: StrokeSource;
  addCharacters(file: CharactersFile): void;
}

export function createLevelCatalog(words: readonly PackageWordsFile[], characters: readonly CharactersFile[]): LevelCatalog {
  const all = catalogFromPackages(words).words();
  const table: Record<string, CharactersFile['characters'][string]> = {};
  for (const file of characters) {
    Object.assign(table, file.characters);
  }
  const strokes = createCharacterLoader({ characters: table });
  return {
    words: () => all,
    strokes,
    addCharacters: (file) => { Object.assign(table, file.characters); },
  };
}
