# ADR-0025. Herramientas del lienzo: Ver trazos con ayuda a la vista, Pista y Diccionario

- **Estado:** Aceptada por el autor con un cambio (2026-11-30, al revisar los ADR después del sprint 5): «Ver trazos» avisa en el contorno, y si se confirma la etapa se repite (regla 7; la guía quedó sin aviso por el pedido n.º 28). Las herramientas las pidió al revisar el sprint 3 (`docs/pendientes.md`, n.º 4 a 8)
- **Fecha:** 2026-11-30 (sprint 4)
- **Sustituye:** las reglas 3, 4 y 5 del ADR-0021
- **Modifica:** HU-02 de la especificación; las herramientas del lienzo de Penpot

## Contexto
El ADR-0021 puso bajo el lienzo las cuatro herramientas de Penpot: Deshacer, Ver trazos, Pinyin y Audio. Al revisar el sprint 3, el autor pidió:
- quitar Pinyin (n.º 4) y Deshacer (n.º 7);
- quitar Ver trazos cuando el carácter no está dibujado, es decir, en el lienzo en blanco y en el repaso (n.º 5);
- agregar un botón de **pista** que muestre solo el siguiente trazo (n.º 6);
- agregar un botón para abrir el **diccionario** desde la sesión. En la etapa evaluada cuenta como no saber la palabra, pregunta antes en un modal y, al volver, el estudiante sigue en el mismo trazo (n.º 8).

La calificación de la pista y del diccionario ya la fijó el ADR-0023. Falta decidir en qué etapa aparece cada herramienta y cómo se abre la ficha sin perder el trazo.

## Decisión
1. **Herramientas por etapa** (`canvasTools` en `src/domain/canvas-tools.ts`):

   | Etapa | Herramientas |
   |---|---|
   | Guía | Ver trazos, Diccionario |
   | Contorno | Ver trazos, Pista, Diccionario |
   | Lienzo en blanco (palabra nueva o repaso) | Pista, Diccionario (con confirmación) |
   | Practicar desde la ficha (ADR-0015) | Pista |

   - En la guía no hay Pista, porque el siguiente trazo ya está marcado.
   - Al practicar desde la ficha no hay Diccionario, porque se viene de él.
   - Audio sigue esperando a HU-18.
2. **Pista.** Marca el siguiente trazo en el color de marca y repite el resaltado hasta el siguiente acierto, como la guía. Solo se marca en el lienzo: el aviso de texto se quitó en el sprint 7.
   - En la etapa evaluada cuenta como pista, una vez por trazo. ADR-0023: da «difícil», sin importar cuántas.
   - En el contorno se muestra, pero no cuenta.
   - La pista automática al tercer error se mantiene (HU-02). Si el trazo ya tenía una pista, no suma otra.
3. **Diccionario.**
   - En la etapa evaluada, un diálogo pregunta «¿Abrir el diccionario?» y explica que la palabra contará como no sabida. El botón con el foco inicial es «Seguir escribiendo».
   - Si se confirma, la palabra queda marcada (ADR-0023, regla 4) y la ficha se abre **en un diálogo sobre el ejercicio**. El lienzo sigue montado debajo, así que al cerrarla se vuelve al mismo trazo. La ficha de la sesión muestra el carácter con su animación, el pinyin, la definición y el orden de trazos; no navega a otras palabras.
   - En la guía y el contorno se abre sin preguntar.
   - La regla se explica en el propio diálogo. Al cerrar el sprint, el autor pidió quitar de Inicio la nota con la regla y el enlace «Ver el diccionario». El diccionario ya está en la barra inferior, y la nota repetía lo que dice el diálogo justo cuando hace falta. Esto deja de cumplir al pie de la letra la regla 4 del ADR-0023, que pedía explicarla «al empezar la sesión».
4. **Diálogo nativo.** Penpot no tiene componente de diálogo. Se usa `<dialog>` con `showModal()` (`dialogo()` en `src/ui/componentes`): vuelve inerte el resto de la página, atrapa el foco, se cierra con Escape y devuelve el foco al botón que lo abrió (RNF-04). El fondo es la tinta del tema al 45 %.
5. **Sin Deshacer ni Pinyin.** El dominio deja de tener los eventos `undo` y `showOrder`. Sin Deshacer no hay forma de borrar errores, que era el riesgo que la regla 4 del ADR-0021 evitaba. El pinyin queda siempre a la vista, porque es parte de la consigna (HU-04).
6. **Íconos.** Pista usa el ícono `eye` (antes era el de Pinyin) y Diccionario usa `dict`, el de la barra de navegación. No hace falta ningún ícono fuera de Penpot.
7. **Ver trazos repite la etapa del contorno** (cambio del autor al aceptar este ADR, sprint 6; precisado por el pedido n.º 28). Ver la animación y después copiarla no demuestra que se aprendió el orden, así que en el contorno la animación tiene un costo. En la guía, que es la primera vez que se escribe la palabra, «Ver trazos» anima sin aviso y la etapa cuenta:
   - Al pulsar «Ver trazos», un diálogo pregunta «¿Ver los trazos?» y explica que la etapa no contará. El foco inicial está en «Seguir escribiendo», y Escape cancela.
   - Si se confirma, se ve la animación y el estudiante termina la palabra como práctica. Al terminar, el mensaje dice «Viste los trazos: esta etapa se repite más adelante».
   - La palabra vuelve después de tres turnos en la **misma** etapa (`repeatStage` en `src/domain/session.ts`), y el turno repetido suma un ejercicio a la barra de la sesión. En el regreso, «Ver trazos» sigue disponible con el mismo aviso.
   - Basta con verla en un carácter para repetir la etapa de toda la palabra.
   - No cambia la tarjeta ni la calificación: la guía y el contorno no se califican (Tabla 6).
   - La presentación (ADR-0021) y la ficha siguen animando sin aviso, porque no son una etapa.
   - Como la guía no se repite, ninguna palabra vuelve a la guía por `repeatStage`.

## Alternativas descartadas
- **Navegar a la ficha y volver a montar el lienzo** con `quizStartStrokeNum`. Pierde el resaltado y los errores de Hanzi Writer, y duplica el estado del intento. El diálogo no toca el ejercicio.
- **Pista también en la guía.** Repite lo que la guía ya muestra.
- **Diccionario también al practicar desde la ficha.** Llevaría a la misma ficha de la que se viene.
- **Un diálogo hecho a mano con `div` y `aria-modal`.** El elemento nativo ya resuelve el foco, Escape y la inercia del fondo.
- **Avisar también en la guía** (primera versión de la regla 7). El autor la quitó al probarla (pedido n.º 28): la primera vez que se escribe la palabra, ver el orden es parte de aprenderla.
- **Al volver la palabra, ocultar «Ver trazos»** (regla 7). Obligaría a escribirla sin la animación, pero le quita al estudiante la decisión. El autor eligió dejar el botón con el mismo aviso.
- **Terminar el turno en cuanto acaba la animación** (regla 7). Se ahorra copiar lo que se acaba de ver, pero deja el turno sin escritura, y el carácter animado no se practica con la mano.

## Consecuencias
- Hay que actualizar la propuesta n.º 12: cambiar HU-02 y las herramientas del lienzo en Penpot (Ver trazos solo con ayuda a la vista, Pista, Diccionario y Audio), y agregar a Penpot un componente de diálogo.
- Las reglas viven en el dominio (`canvas-tools`, `character-attempt`) y se prueban sin el DOM. Las E2E comprueban las herramientas de cada etapa, el diálogo de confirmación y la vuelta al mismo trazo.
