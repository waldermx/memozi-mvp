/** La animación de un carácter: se despinta y se dibuja trazo a trazo, y avisa cuando termina. */
export interface Animacion {
  readonly ocultar: () => void;
  readonly animar: (listo: () => void) => void;
}

/**
 * Pedido n.º 1: en las palabras de varios caracteres, la animación del orden muestra los caracteres
 * uno por uno. Pedirla otra vez mientras corre no la duplica; al terminar se puede repetir.
 */
export function encadenar(pasos: readonly Animacion[]): () => void {
  let corriendo = false;
  const desde = (i: number): void => {
    const paso = pasos[i];
    if (paso === undefined) {
      corriendo = false;
      return;
    }
    paso.animar(() => { desde(i + 1); });
  };
  return () => {
    if (corriendo) {
      return;
    }
    corriendo = true;
    desde(0);
  };
}
