import type { ContentCatalog, ContentWord } from '../../application/ports';
import type { HskLevel } from '../../domain/levels';

/** Forma del archivo palabras.json publicado por content:build. */
export interface PackageWordsFile {
  readonly level: string;
  readonly words: readonly {
    readonly id: string;
    readonly number: number;
    readonly hsk: HskLevel;
    readonly lesson: number;
    readonly simplified: string;
    readonly pinyin: string;
    readonly characters: readonly string[];
    readonly definitions: { readonly es: { readonly text: string } };
  }[];
}

/** Adaptador del puerto ContentCatalog sobre el paquete de contenido (ADR-0006). */
export function catalogFromPackage(file: PackageWordsFile): ContentCatalog {
  const words: ContentWord[] = file.words.map((w) => ({
    id: w.id,
    number: w.number,
    level: w.hsk,
    lesson: w.lesson,
    simplified: w.simplified,
    pinyin: w.pinyin,
    characters: w.characters,
    definition: w.definitions.es.text,
  }));
  return { words: () => words };
}

/**
 * RF-15: junta los paquetes de varios niveles. El orden es nivel y luego número, porque la cola
 * agrega las palabras nuevas en ese orden (HSK 1 antes que HSK 2).
 */
export function catalogFromPackages(files: readonly PackageWordsFile[]): ContentCatalog {
  const words = files
    .flatMap((file) => catalogFromPackage(file).words())
    .sort((a, b) => a.level - b.level || a.number - b.number);
  return { words: () => words };
}
