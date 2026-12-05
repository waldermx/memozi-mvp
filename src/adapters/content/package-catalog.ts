import type { ContentCatalog, ContentWord } from '../../application/ports';
import type { HskLevel } from '../../domain/levels';

/** Forma del archivo palabras.json publicado por content:build. */
export interface PackageWordsFile {
  readonly level: string;
  /** ADR-0038: cada lección con su título de tema. */
  readonly lessons?: readonly { readonly number: number; readonly title?: string }[];
  readonly words: readonly {
    readonly id: string;
    readonly number: number;
    readonly hsk: HskLevel;
    readonly lesson: number;
    readonly simplified: string;
    readonly pinyin: string;
    readonly characters: readonly string[];
    /** ADR-0051: `source` dice si la definición es propia o un borrador escrito con IA. */
    readonly definitions: { readonly es: { readonly text: string; readonly source?: string } };
    /** ADR-0036: grabación de audio-cmn dentro del paquete («audio/12.mp3»). */
    readonly audio?: string;
  }[];
}

/** Adaptador del puerto ContentCatalog sobre el paquete de contenido (ADR-0006). */
export function catalogFromPackage(file: PackageWordsFile): ContentCatalog {
  const titles = new Map((file.lessons ?? []).flatMap((l) => (l.title === undefined ? [] : [[l.number, l.title] as const])));
  const words: ContentWord[] = file.words.map((w) => {
    const lessonTitle = titles.get(w.lesson);
    // ADR-0051 y N-05: content:build escribe «Borrador…» como fuente de las definiciones de HSK 2 a 6.
    const draft = w.definitions.es.source?.startsWith('Borrador') === true;
    return {
      id: w.id,
      number: w.number,
      level: w.hsk,
      lesson: w.lesson,
      simplified: w.simplified,
      pinyin: w.pinyin,
      characters: w.characters,
      definition: w.definitions.es.text,
      ...(lessonTitle === undefined ? {} : { lessonTitle }),
      ...(draft ? { definitionDraft: true as const } : {}),
      ...(w.audio === undefined ? {} : { audio: w.audio }),
    };
  });
  return { words: () => words };
}

/**
 * RF-15: junta los paquetes de varios niveles. El orden es nivel y luego número, porque la cola
 * agrega las palabras nuevas en ese orden (HSK 1 antes que HSK 2).
 */
export function catalogFromPackages(files: readonly PackageWordsFile[]): ContentCatalog {
  const words = files
    .flatMap((file) => catalogFromPackage(file).words())
    // ADR-0038: por nivel, luego por lección por tema y, dentro de la lección, por número oficial.
    .sort((a, b) => a.level - b.level || a.lesson - b.lesson || a.number - b.number);
  return { words: () => words };
}
