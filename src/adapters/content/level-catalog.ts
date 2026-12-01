import type { ContentCatalog, ContentWord, StrokeSource } from '../../application/ports';
import type { HskLevel } from '../../domain/levels';
import { createCharacterLoader, type CharactersFile } from './character-loader';
import { catalogFromPackages, type PackageWordsFile } from './package-catalog';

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

export function createLevelCatalog(packages: readonly LevelPackage[]): LevelCatalog {
  const byLevel = new Map<HskLevel, LevelPackage>();
  let words: readonly ContentWord[] = [];
  let characters: CharactersFile['characters'] = {};
  const levelOf = (pkg: LevelPackage): HskLevel => pkg.words.words[0]?.hsk ?? (Number(pkg.words.level.replace('HSK', '')) as HskLevel);
  const rebuild = (): void => {
    const sorted = [...byLevel.entries()].sort(([a], [b]) => a - b).map(([, pkg]) => pkg);
    words = catalogFromPackages(sorted.map((pkg) => pkg.words)).words();
    characters = Object.assign({}, ...sorted.map((pkg) => pkg.characters.characters)) as CharactersFile['characters'];
  };
  for (const pkg of packages) {
    byLevel.set(levelOf(pkg), pkg);
  }
  rebuild();
  const loader = (character: string): ReturnType<StrokeSource> => createCharacterLoader({ characters })(character);
  return {
    words: () => words,
    strokes: loader,
    levels: () => [...byLevel.keys()].sort((a, b) => a - b),
    add: (pkg) => {
      byLevel.set(levelOf(pkg), pkg);
      rebuild();
    },
    remove: (level) => {
      if (byLevel.delete(level)) {
        rebuild();
      }
    },
  };
}
