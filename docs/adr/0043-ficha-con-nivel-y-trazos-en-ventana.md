# ADR-0043. La ficha dice su nivel y los trazos se ven en una ventana

- **Estado:** Aceptada (decisión del autor, sprint 7, 2026-12-01)
- **Fecha:** 2026-12-01
- **Precisa:** HU-10 (ficha), ADR-0025 (Ver trazos), pedido n.º 5 (orden de trazos en la presentación)

## Contexto
La ficha no dice de qué nivel es la palabra; con seis niveles y la búsqueda (ADR-0032), una ficha puede ser de cualquiera. Además, la ficha, la ficha dentro de la sesión y la presentación de una palabra nueva muestran siempre la tarjeta «Orden de trazos», con una imagen por trazo. El autor pidió el 2026-12-01 que esas imágenes no se vean hasta pulsar «Ver trazos», y que ese botón abra una ventana con los trazos y la animación.

## Decisión
1. **Nivel en la ficha.** Junto al pinyin, un distintivo «HSK n». Solo en la ficha del diccionario (decisión del autor).
2. **Ventana «Trazos de 好»** (`<dialog>` con nombre accesible). Tiene:
   - la animación de la palabra completa, carácter por carácter, que empieza al abrir y se repite con «Repetir»;
   - debajo, el orden de trazos de cada carácter (la tarjeta de hoy, sin cambios);
   - «Cerrar». Escape también la cierra, y el foco vuelve a «Ver trazos».
3. **Dónde.** La tarjeta «Orden de trazos» sale de la ficha, de la ficha dentro de la sesión y de la presentación de una palabra nueva. En las tres, «Ver trazos» abre la ventana. Con reducir movimiento, la animación no corre sola: queda el orden de trazos y «Repetir» la muestra.
4. **El lienzo no cambia.** En la guía y el contorno, «Ver trazos» sigue animando sobre el lienzo, con su aviso en el contorno (ADR-0025 y pedido n.º 28).

## Alternativas descartadas
- **Plegar la tarjeta con «Mostrar orden de trazos».** El autor pidió una ventana con la animación.
- **El nivel en las filas del diccionario.** Las filas ya van bajo «HSK n · Lección m»; el autor lo pidió solo en la ficha.

## Consecuencias
- La presentación de una palabra nueva queda más corta: el orden se ve al pulsar «Ver trazos». Hay que comprobar con el autor que la ayuda de la presentación (pedido n.º 5) siga clara.
- **Pruebas:** E2E de la ficha con «HSK 1» y sin imágenes de trazos visibles, de la ventana con su nombre, «Repetir», Escape y el foco, y de la presentación. Se actualizan las E2E que buscaban «Orden de trazos» en la pantalla.
