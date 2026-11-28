/**
 * Cargador de trazos para Hanzi Writer desde el paquete publicado (RNF-05: sin pedir
 * datos a terceros). Devuelve los datos en el formato que espera la librería.
 */

export interface CharacterData {
  readonly strokes: readonly string[];
  readonly medians: readonly (readonly (readonly [number, number])[])[];
  readonly radical?: string;
}

/** Forma del archivo caracteres.json publicado por content:build. */
export interface CharactersFile {
  readonly characters: Readonly<Record<string, { readonly strokes: readonly string[]; readonly medians: CharacterData['medians']; readonly radical: string | null }>>;
}

export function createCharacterLoader(file: CharactersFile): (character: string) => CharacterData | undefined {
  return (character) => {
    const entry = file.characters[character];
    if (entry === undefined) {
      return undefined;
    }
    return {
      strokes: entry.strokes,
      medians: entry.medians,
      ...(entry.radical === null ? {} : { radical: entry.radical }),
    };
  };
}
