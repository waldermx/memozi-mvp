# ADR-0023. Calificación: la pista baja a «difícil» y abrir el diccionario cuenta como no saber

- **Estado:** Aceptada por el autor (2026-11-30, revisión del sprint 3). Se implementa en el sprint 4
- **Fecha:** 2026-11-30
- **Modifica:** Tabla 6 y Figura 3 de la especificación; ADR-05 de la especificación; ADR-0021, regla 3

## Contexto
La Tabla 6 de la especificación califica con dos valores de FSRS: «bien» si todos los caracteres se escribieron sin errores ni pistas, y «otra vez» en cualquier otro caso. La pista solo aparecía sola, después de tres errores, así que siempre iba acompañada de errores.

Al revisar el sprint 3, el autor pidió cambiar las herramientas del lienzo (`docs/pendientes.md`):
- un **botón de pista** que el estudiante pide y que muestra solo el siguiente trazo;
- un **botón de diccionario** que abre la ficha durante la sesión.

Con la Tabla 6 tal como está, pedir una pista valdría lo mismo que equivocarse, y abrir el diccionario no tendría regla.

## Decisión
1. **Un error da «otra vez»**, como ahora.
2. **Una pista pedida sin errores da «difícil»** (`Rating.Hard` de FSRS). La pista baja un poco la calificación: la tarjeta avanza, pero con un intervalo menor que «bien». Da igual cuántas pistas se pidan.
3. **Abrir el diccionario en la etapa evaluada cuenta como no saber la palabra** y la califica «otra vez», aunque después se escriba sin errores.
   - La regla se explica al empezar la sesión.
   - Cada vez que se pulsa el botón, un modal pregunta si está seguro y recuerda que la palabra contará como no sabida.
   - En la guía y el contorno no se califica, así que no pregunta.
4. **La pista automática al tercer error se mantiene.** Como llega con tres errores, la palabra ya es «otra vez».
5. `Grade` del dominio pasa de dos valores a tres: `again`, `hard` y `good`. El adaptador de FSRS traduce `hard` a `Rating.Hard`. «Fácil» sigue sin usarse.

## Alternativas descartadas
- **Que la pista siga dando «otra vez».** Castiga igual pedir ayuda que equivocarse, y desalienta usar la pista justo cuando sirve.
- **Que el diccionario cuente como una pista más («difícil»).** La ficha muestra el carácter completo con su animación: es ver la respuesta, no un trazo.
- **Bloquear el diccionario en la etapa evaluada.** Quita una salida al estudiante atascado. Es preferible avisar y calificar.

## Consecuencias
- Hay que actualizar estos lugares de la especificación (propuesta n.º 13):
  - §3.4, texto de la Figura 3: «MemoZi usa solo dos» calificaciones.
  - Figura 3: el rombo «¿Todos los caracteres sin error ni pista?» y sus dos salidas.
  - Tabla 6: las filas de la pista y la nota «las calificaciones “difícil” y “fácil” no se usan en el MVP».
  - HU-04 (Tabla 3): «Si hubo un error o una pista, la calificación es “otra vez”».
  - Tabla 12, ADR-05: «Solo “otra vez” y “bien”, según la Tabla 6».
  - Tabla 17, pregunta «¿Cómo califica FSRS si el estudiante no se autoevalúa?».
- Y estos de la tesis, que llevan el mismo texto con otra numeración:
  - §3.10.2: el párrafo «De las cuatro calificaciones de FSRS… se usan, por lo tanto, solo dos».
  - §3.10.2: el texto de la Figura 15.
  - Figura 15: es la misma imagen que la Figura 3 de la especificación.
  - Tabla 8: es la Tabla 6 de la especificación.
  - Anexo B, HU-04.
  - Anexo C, ADR-05.
- El resumen de sesión cuenta «aciertos a la primera» solo con «bien»; una palabra con pista no es acierto a la primera.
- Con una sola pista sin errores, una palabra nueva puede pasar a repaso con un intervalo corto. Habrá que ver con datos de uso si conviene un tope de pistas.
