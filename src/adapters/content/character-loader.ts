import type { CharacterStrokes, Etymology, StrokeSource } from '../../application/ports';

/**
 * Cargador de trazos para Hanzi Writer desde el paquete publicado (RNF-05: sin pedir
 * datos a terceros). Devuelve los datos en el formato que espera la librería.
 */


/** Forma del archivo caracteres.json publicado por content:build. */
export interface CharactersFile {
  readonly characters: Readonly<
    Record<
      string,
      {
        readonly strokes: string[];
        readonly medians: number[][][];
        readonly radical: string | null;
        /** ADR-0039. */
        readonly radicalMeaning?: string;
        /** ADR-0048. */
        readonly meaning?: string;
        readonly etymology?: Etymology;
      }
    >
  >;
}

export function createCharacterLoader(file: CharactersFile): StrokeSource {
  return (character) => {
    const entry = file.characters[character];
    // RNF-05: los trazos salen del paquete publicado, nunca de un CDN.
    if (entry === undefined) {
      return undefined;
    }
    const strokes: CharacterStrokes = {
      strokes: entry.strokes,
      medians: entry.medians,
      ...(entry.radical === null ? {} : { radical: entry.radical }),
      ...(entry.radicalMeaning === undefined ? {} : { radicalMeaning: entry.radicalMeaning }),
      ...(entry.meaning === undefined ? {} : { meaning: entry.meaning }),
      ...(entry.etymology === undefined ? {} : { etymology: entry.etymology }),
    };
    return strokes;
  };
}
