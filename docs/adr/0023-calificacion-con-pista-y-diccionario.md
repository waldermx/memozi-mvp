# ADR-0023. Calificación en tres niveles: pocos errores o una pista dan «difícil», varios errores o el diccionario dan «otra vez»

- **Estado:** Aceptada por el autor (2026-11-30, revisión del sprint 3). Se implementa en el sprint 4
- **Fecha:** 2026-11-30
- **Modifica:** Tabla 6 y Figura 3 de la especificación; ADR-05 de la especificación; ADR-0021, regla 3

## Contexto
La Tabla 6 de la especificación califica con dos valores de FSRS: «bien» si todos los caracteres se escribieron sin errores ni pistas, y «otra vez» en cualquier otro caso. La pista solo aparecía sola, después de tres errores, así que siempre iba acompañada de errores.

Al revisar el sprint 3, el autor pidió cambiar las herramientas del lienzo (`docs/pendientes.md`):
- un **botón de pista** que el estudiante pide y que muestra solo el siguiente trazo;
- un **botón de diccionario** que abre la ficha durante la sesión.

Con la Tabla 6 tal como está, pedir una pista valdría lo mismo que equivocarse, y abrir el diccionario no tendría regla. Además, el autor considera que un solo error no indica haber olvidado el carácter. La tesis ya lo anticipaba en §3.10.2: «un solo error pesa igual que varios, por lo que deberá revisarse cuando haya datos».

## Decisión
1. **Sin errores ni pistas da «bien»**, como ahora.
2. **Uno o dos errores en un carácter, o una pista pedida, dan «difícil»** (`Rating.Hard` de FSRS). La tarjeta avanza, pero con un intervalo menor que «bien». Un error suelto no significa haber olvidado el carácter. Da igual cuántas pistas se pidan.
3. **Tres errores o más en un mismo carácter dan «otra vez»** y la palabra vuelve a la cola.
   - El umbral coincide con la pista automática (`HINT_AFTER_MISTAKES = 3`): si el estudiante llegó a necesitarla, no recordaba el carácter.
   - Se cuenta por carácter, no por palabra. Una palabra de tres caracteres con un error en cada uno da «difícil», no «otra vez».
   - El autor pidió «por lo menos 3 o 4». Se elige 3 para alinearlo con la pista. Es una constante del dominio y se revisará con datos de uso.
4. **Abrir el diccionario en la etapa evaluada cuenta como no saber la palabra** y la califica «otra vez», aunque después se escriba sin errores.
   - La regla se explica al empezar la sesión.
   - Cada vez que se pulsa el botón, un modal pregunta si está seguro y recuerda que la palabra contará como no sabida.
   - En la guía y el contorno no se califica, así que no pregunta.
5. **La pista automática al tercer error se mantiene.** Como llega con tres errores, la palabra ya es «otra vez».
6. `Grade` del dominio pasa de dos valores a tres: `again`, `hard` y `good`. El adaptador de FSRS traduce `hard` a `Rating.Hard`. «Fácil» sigue sin usarse.

## Alternativas descartadas
- **Que un error dé «otra vez»** (la Tabla 6 vigente). Un trazo equivocado por descuido reinicia la tarjeta igual que haberla olvidado.
- **Contar los errores por palabra.** Las palabras largas tendrían más probabilidad de caer en «otra vez» solo por su número de trazos.
- **Que la pista siga dando «otra vez».** Castiga igual pedir ayuda que equivocarse, y desalienta usar la pista justo cuando sirve.
- **Que el diccionario cuente como una pista más («difícil»).** La ficha muestra el carácter completo con su animación: es ver la respuesta, no un trazo.
- **Bloquear el diccionario en la etapa evaluada.** Quita una salida al estudiante atascado. Es preferible avisar y calificar.

## Consecuencias
- Hay que actualizar estos lugares de la especificación (propuesta n.º 13):
  - §3.4, texto de la Figura 3: «MemoZi usa solo dos» calificaciones.
  - Figura 3: el rombo «¿Todos los caracteres sin error ni pista?» y sus dos salidas.
  - Tabla 6: las filas «Hubo al menos un trazo equivocado», «Se mostró la pista», «Palabra nueva: hubo errores en la etapa de lienzo en blanco» y la nota «las calificaciones “difícil” y “fácil” no se usan en el MVP».
  - HU-04 (Tabla 3): «Si hubo un error o una pista, la calificación es “otra vez”».
  - Tabla 12, ADR-05: «Solo “otra vez” y “bien”, según la Tabla 6».
  - Tabla 17, pregunta «¿Cómo califica FSRS si el estudiante no se autoevalúa?»: la respuesta dice «con cualquier error, “otra vez”».
- Y estos de la tesis, que llevan el mismo texto con otra numeración:
  - §3.10.2: el párrafo «La palabra se considera correcta si todos sus caracteres se escribieron sin errores; si hubo al menos uno, vuelve a la cola… se usan, por lo tanto, solo dos».
  - §3.10.2: el texto de la Figura 15.
  - Figura 15: es la misma imagen que la Figura 3 de la especificación.
  - Tabla 8: es la Tabla 6 de la especificación.
  - Anexo B, HU-04.
  - Anexo C, ADR-05.
- El resumen de sesión cuenta «aciertos a la primera» solo con «bien». Una palabra con pista o con algún error no es acierto a la primera.
- `word-outcome` recibe un resultado por carácter, pero `TraceOutcome` solo guarda la suma de errores. Habrá que pasar también el máximo por posición. En 爸爸 cada 爸 cuenta aparte, aunque `errorsByChar` los sume para el registro (Tabla 9).
- Una palabra nueva con «difícil» pasa a repaso con un intervalo corto, en vez de repetirse en la sesión. Habrá que ver con datos de uso si conviene subir o bajar el umbral.
