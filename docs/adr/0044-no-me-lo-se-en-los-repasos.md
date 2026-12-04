# ADR-0044. Botón «No me lo sé» en los repasos

- **Estado:** Aceptada (decisión del autor, sprint 7, 2026-12-01)
- **Fecha:** 2026-12-01
- **Precisa:** ADR-0023 (calificación), Tabla 6, §3.4 y pedido n.º 9 (motivo de la calificación)

## Contexto
En un repaso, la palabra se escribe de memoria en el lienzo en blanco (§3.4). Si no se recuerda, hoy hay dos salidas, y las dos son lentas: fallar tres veces un carácter o abrir el diccionario, que pide confirmación. Las dos califican «Otra vez» (ADR-0023, reglas 3 y 4). El autor pidió el 2026-12-01 un botón para decir directamente que no se la sabe.

## Decisión
1. **Solo en los repasos** (decisión del autor): «No me lo sé» va en las herramientas del lienzo en blanco de una palabra ya estudiada. No aparece en la guía, el contorno ni el lienzo en blanco de una nueva.
2. **Al pulsarlo** (decisión del autor: calificar y seguir), sin confirmación:
   - la palabra se califica «Otra vez» con un motivo nuevo, `noLaSe`;
   - el lienzo muestra la palabra completa;
   - el mensaje dice «No te la sabías · valorado como «Otra vez»», y «Continuar» pasa a la siguiente tarjeta, como al terminar cualquier palabra.

   No hay que escribirla.
3. **Después.** Igual que con cualquier «Otra vez» (Tabla 6): la tarjeta vuelve al final de la cola de la sesión, en blanco.
4. **Avances** cuentan el repaso como «Otra vez», igual que si se hubiera fallado.

## Alternativas descartadas
- **Ver la animación y reescribirla sobre el contorno.** El autor eligió solo calificar y seguir.
- **Volver a aprender la palabra desde la guía.** Mezcla repasos con palabras nuevas y cambia la cola.
- **Pedir confirmación.** El botón existe para no tener que pasar por pasos de más.

## Consecuencias
- **Pruebas:** unitarias de la calificación con `noLaSe` y de que la tarjeta vuelve al final de la cola; E2E de un repaso de 八 con «No me lo sé»: el mensaje, «Continuar» y que el botón no aparece en una palabra nueva.
- **Riesgo:** un toque sin querer califica «Otra vez». Va al final de las herramientas, separado de «Pista».
