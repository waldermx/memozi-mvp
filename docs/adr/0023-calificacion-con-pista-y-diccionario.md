# ADR-0023. Calificación automática de trazos en cuatro niveles

- **Estado:** Aceptada por el autor (2026-11-30, revisión del sprint 3). Se implementa en el sprint 4
- **Fecha:** 2026-11-30
- **Revisión (2026-12-02, pedido n.º 36):** se amplía el margen de errores, se relaja el reconocimiento del trazo y se añade «excelente» por decisión del autor.
- **Modifica:** Tabla 6 y Figura 3 de la especificación; ADR-05 de la especificación; ADR-0021, regla 3

## Contexto
La Tabla 6 de la especificación califica con dos valores de FSRS: «bien» si todos los caracteres se escribieron sin errores ni pistas, y «otra vez» en cualquier otro caso. La pista solo aparecía sola, después de tres errores, así que siempre iba acompañada de errores.

Al revisar el sprint 3, el autor pidió cambiar las herramientas del lienzo (`docs/pendientes.md`):
- un **botón de pista** que el estudiante pide y que muestra solo el siguiente trazo;
- un **botón de diccionario** que abre la ficha durante la sesión.

Con la Tabla 6 tal como está, pedir una pista valdría lo mismo que equivocarse, y abrir el diccionario no tendría regla. Además, el autor considera que un solo error no indica haber olvidado el carácter. La tesis ya lo anticipaba en §3.10.2: «un solo error pesa igual que varios, por lo que deberá revisarse cuando haya datos».

## Decisión
1. **Sin pistas, cero o un error en toda la palabra dan «excelente»** (`Rating.Easy` de FSRS); dos errores en toda la palabra dan **«bien»** (`Rating.Good`), salvo que se cumpla una regla de «otra vez».
2. **Tres o más errores en toda la palabra, o cualquier pista, dan «difícil»** (`Rating.Hard`), salvo que se cumpla una regla de «otra vez».
3. **Cinco errores o más en un mismo carácter dan «otra vez»** y la palabra vuelve a la cola.
   - Se cuenta por carácter, no por palabra. Cinco errores repartidos entre dos caracteres dan «difícil» si ninguno acumula los cinco.
   - El umbral original era de tres errores por carácter. Se sube a cinco sin retrasar la pista y se revisará con datos de uso.
4. **Abrir el diccionario en la etapa evaluada cuenta como no saber la palabra** y la califica «otra vez», aunque después se escriba sin errores.
   - La regla se explica al empezar la sesión.
   - Cada vez que se pulsa el botón, un modal pregunta si está seguro y recuerda que la palabra contará como no sabida.
   - En la guía y el contorno no se califica, así que no pregunta.
5. **La pista automática al tercer error del mismo trazo se mantiene.** Mostrarla no fuerza «otra vez».
6. `Grade` tiene cuatro valores: `again`, `hard`, `good` y `easy`. El adaptador traduce «excelente» a `Rating.Easy`: puede programar un intervalo mayor y graduar una tarjeta nueva antes que «bien». Estos umbrales son una decisión de diseño por validar con datos de uso, no un resultado empírico demostrado.
7. El cuestionario de Hanzi Writer usa `leniency: 1.15` en vez del valor predeterminado `1`, para aceptar algo más de variación sin desactivar la comprobación de orden ni dirección.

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
- El resumen de sesión y los avances cuentan aciertos solo cuando no hubo errores ni pistas ni se reveló la respuesta. Por tanto, «excelente» con un error no es un acierto a la primera.
- El respaldo cambia de formato para incluir `easy`. Este texto decía «versión 3», pero ninguna compilación produjo ese formato: el cambio salió junto con el del ADR-0046 como **versión 4**, y la 3 quedó reservada sin uso (corrección del 2026-12-03, H-10). Se siguen importando las versiones 1 y 2; las versiones anteriores de la app no pueden leer la 4.
- `word-outcome` recibe un resultado por carácter, pero `TraceOutcome` solo guarda la suma de errores. Habrá que pasar también el máximo por posición. En 爸爸 cada 爸 cuenta aparte, aunque `errorsByChar` los sume para el registro (Tabla 9).
- Una palabra nueva con «difícil» pasa a repaso con un intervalo corto, en vez de repetirse en la sesión. Habrá que ver con datos de uso si conviene subir o bajar el umbral.

## Pregunta abierta para el autor (revisión del 2026-12-03)
La regla de cuatro notas no cambia: es la decisión del pedido n.º 36. La revisión señala una limitación que conviene decir en la tesis o reconsiderar con datos:
- **«Excelente» con un error.** Una palabra escrita con un trazo equivocado recibe la nota más alta de FSRS (`Rating.Easy`). Su intervalo puede ser mayor que el de «bien», aunque el estudiante se equivocó y la misma palabra no cuenta como acierto a la primera en el resumen ni en Avances.
- Opciones: dejarlo así y decirlo en el §3.10.2 y la Tabla 8 de la tesis; reservar «excelente» para cero errores (un error daría «bien»); o medir con datos de uso antes de decidir.
- Hasta que el autor decida, la app y las pruebas (`tests/unit/domain/grading.test.ts`) siguen la regla tal como está.
