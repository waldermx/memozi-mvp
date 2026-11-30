import type { ContentCatalog, ContentWord } from '../../application/ports';

/** Forma del archivo palabras.json publicado por content:build. */
export interface PackageWordsFile {
  readonly words: readonly {
    readonly id: string;
    readonly number: number;
    readonly lesson: number;
    readonly simplified: string;
    readonly pinyin: string;
    readonly characters: readonly string[];
    readonly definitions: { readonly es: { readonly text: string } };
  }[];
}

export function catalogFromPackages(_files: readonly PackageWordsFile[]): ContentCatalog {
  return { words: () => [] };
}

/** Adaptador del puerto ContentCatalog sobre el paquete de contenido (ADR-0006). */
export function catalogFromPackage(file: PackageWordsFile): ContentCatalog {
  const words: ContentWord[] = file.words.map((w) => ({
    id: w.id,
    number: w.number,
    level: 1,
    lesson: w.lesson,
    simplified: w.simplified,
    pinyin: w.pinyin,
    characters: w.characters,
    definition: w.definitions.es.text,
  }));
  return { words: () => words };
}
