export type Animacion = (listo: () => void) => void;

export function encadenar(pasos: readonly Animacion[]): () => void {
  return () => {
    for (const paso of pasos) {
      paso(() => undefined);
    }
  };
}
