# ADR-0021. Ayudas del lienzo: presentación, deshacer y ver trazos

- **Estado:** Propuesta (implementada; espera la ratificación del autor); las reglas 3, 4 y 5 las sustituye el [ADR-0025](0025-herramientas-del-lienzo-pista-y-diccionario.md) (sprint 4). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 3)

## Contexto
HU-02 define tres etapas (guía, contorno y lienzo en blanco), la pista al tercer error y la animación del orden de los trazos. La Tabla 6 califica «otra vez» si hubo «un error o una pista».

El diseño de Penpot agrega tres elementos que la especificación no menciona:
- **Una pantalla de presentación** antes de la guía («Aprendizaje 1 · Presentación»). Muestra el carácter con su orden de trazos en miniaturas y el botón «Empezar a trazar». El indicador de pasos tiene cuatro segmentos.
- **Cuatro herramientas bajo el lienzo:** Deshacer, Ver trazos, Pinyin y Audio.
- **La pista «tras dos errores»** en el nombre de una pantalla. La especificación dice tres (cambio propuesto n.º 5).

Dos de esas herramientas cambian la calificación si no se definen:
- Ver la animación del orden mientras se escribe de memoria revela la respuesta.
- Deshacer podría borrar errores.

## Decisión
1. **Presentación.**
   - Las palabras nuevas empiezan con la presentación. No se califica y no es una de las tres etapas de HU-02.
   - El indicador de pasos marca presentación, guía, contorno y lienzo.
   - Un repaso empieza directamente en el lienzo.
2. **Pista al tercer error**, como dice la especificación. Solo se marca en el lienzo; el aviso de texto bajo el lienzo se quitó en el sprint 7.
3. **Ver trazos en la etapa evaluada cuenta como pista**, una sola vez por carácter. En la guía y el contorno no cuenta, porque esas etapas no se califican (Tabla 6).
4. **Deshacer retrocede un trazo y conserva los errores.** Hanzi Writer no tiene deshacer: se reinicia el cuestionario en el trazo anterior (`quizStartStrokeNum`).
5. **Pinyin** muestra u oculta el pinyin de la palabra. No es una pista: el pinyin ya es parte de la consigna (HU-04).
6. **Audio** queda para HU-18 (Could, sprint 5). El botón no aparece mientras no haya voz.

Las reglas 2 a 4 viven en `src/domain/character-attempt.ts`, que se prueba sin el DOM.

## Alternativas descartadas
- **Que Ver trazos no cuente en el repaso.** Permite escribir copiando la animación y calificar «bien» sin recordar el carácter, lo que contradice el objetivo de HU-04.
- **Deshabilitar Ver trazos en el repaso.** Quita una ayuda que la especificación pide («Se puede ver la animación del orden de los trazos»). Es preferible que el estudiante decida y que la calificación lo refleje.
- **Que Deshacer borre el último error.** Convierte cualquier palabra en «bien» con suficientes intentos.

## Consecuencias
- Se agrega a la sección 6 del proceso el cambio propuesto n.º 10: definir en HU-02 y la Tabla 6 qué cuenta como pista y qué hace Deshacer.
- La presentación alarga la primera práctica de cada palabra en una pantalla. HU-08 limita las pantallas antes de la primera práctica, no dentro de ella.
