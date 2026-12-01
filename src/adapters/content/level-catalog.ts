import type { ContentCatalog, StrokeSource } from '../../application/ports';
import type { HskLevel } from '../../domain/levels';
import type { CharactersFile } from './character-loader';
import type { PackageWordsFile } from './package-catalog';

/**
 * ADR-0037, regla 6: catálogo de varios niveles que cambia al descargar o borrar uno. `words()`
 * devuelve una lista nueva después de cada cambio, para que la interfaz sepa que debe releerla.
 */

export interface LevelPackage {
  readonly words: PackageWordsFile;
  readonly characters: CharactersFile;
}

export interface LevelCatalog extends ContentCatalog {
  readonly strokes: StrokeSource;
  levels(): readonly HskLevel[];
  add(pkg: LevelPackage): void;
  remove(level: HskLevel): void;
}

export function createLevelCatalog(_packages: readonly LevelPackage[]): LevelCatalog {
  return { words: () => [], strokes: () => undefined, levels: () => [], add: () => undefined, remove: () => undefined };
}
