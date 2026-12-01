# ADR-0038. Lecciones por tema guiadas por el HSK Standard Course

- **Estado:** Aceptada (sprint 7, 2026-12-01). Falta la revisión de una muestra por el asesor de contenido.
- **Fecha:** 2026-12-01
- **Revisa:** ADR-0011 (lecciones de 10 palabras en el orden de la lista)
- **Precisa:** ADR-0019 (el nivel lo manda la lista oficial), ADR-0037 (HSK 4 a 6)
- **Implementa:** pedido n.º 33 y propuesta n.º 7 de «Cambios propuestos a la especificación»

## Contexto
Hasta el sprint 6, las lecciones eran bloques de 10 palabras en el orden de la lista oficial, que es alfabético por pinyin (ADR-0011). La lección 1 de HSK 1 juntaba 爱, 八, 爸爸 y 杯子, que no tienen nada en común. El autor decidió agrupar por tema, como los libros (revisión del ADR-0011 del 2026-12-01).

**Referencias, que no entran en la generación:**
- **El libro:** Jiang Liping (dir.), *HSK Standard Course* 1 a 6 (HSK标准教程), Beijing Language and Culture University Press, 2014 a 2016. El autor tiene los PDF fuera del repositorio. Tiene 15, 15, 20, 20, 36 y 40 lecciones.
- **El mazo de Anki** `github.com/RoelTim/mandarin-hsk-standardcourse-anki`, commit `8dbe3f6`, `HSKStandardCourse.apkg` con SHA-256 `4b5678c7…595b`. Anota el nivel y la lección del libro de cada palabra. **No tiene licencia**, así que solo se usa como referencia al redactar y se cita. No se redistribuye.

## Decisión
1. **Una lección por lección del libro, sin partir** (decisión del autor, 2026-12-01). Las de HSK 5 y 6 quedan de 35 a 67 palabras.
2. **Reparto propio en `content/data/lecciones/hskN.psv`**, con las columnas `hanzi|leccion|origen`:
   - **«libro»:** el libro enseña la palabra en esa lección del mismo nivel. Si sale en varias, cuenta la primera.
   - **«tema»:** la palabra no cae sola en una lección. Puede faltar en el mazo, el libro puede enseñarla en otro nivel o estar en las listas suplementarias (补充). Se asigna a la lección de tema más cercano **dentro de su nivel oficial** (ADR-0019).
     - La propuesta la hizo un modelo por OpenRouter (`anthropic/claude-sonnet-5.5`). En HSK 1 a 3 se revisó a mano y se cambiaron dos: 说话 va a «Idiomas y habilidades» y 为 a «Comida y deportes» (因为).
     - Son 16, 14, 42, 86, 201 y 213 palabras, de HSK 1 a HSK 6.
3. **Títulos propios en español**, en `content/data/lecciones/titulos.psv` (`nivel|leccion|titulo`), con CC BY-SA 4.0:
   - HSK 1 a 4: escritos a partir del vocabulario de cada lección y del tema del libro.
   - HSK 5 y 6: un borrador escrito con IA a partir del vocabulario y de los títulos en inglés del índice del libro. Queda pendiente de revisión, como las glosas (ADR-0037).
   - Los títulos nombran el tema; no traducen el texto de la lectura.
4. **Paquete.** Cada lección de `palabras.json` agrega su `title`. Las palabras conservan `lesson`. Dentro de una lección, las palabras van en el orden de la lista oficial (por número).
   - Es compatible hacia atrás: el esquema sigue en 1, y la versión del contenido es la 1.2.0 de este sprint.
   - El generador falla si una palabra no tiene lección, si una lección está fuera de rango, si no tiene título o se queda sin palabras, o si la tabla nombra una palabra que no está en el nivel.
5. **App.** El diccionario muestra el título debajo de «HSK 1 · Lección 1». La cola de palabras nuevas sigue el orden de las lecciones (ADR-0026), así que ahora empieza por «Saludos y disculpas».
6. **El progreso no cambia.** Se guarda por palabra (el id es el hanzi). Solo cambia el orden de las palabras nuevas que vienen.

## Alternativas descartadas
- **Partir las lecciones largas de HSK 5 y 6.** El autor prefirió dejarlas como en el libro.
- **Usar el mazo en la generación.** No tiene licencia: solo se cita.
- **Seguir con los bloques de 10 por pinyin.** Es lo que el autor pidió cambiar.
- **Ordenar las palabras dentro de la lección como en el libro.** Pide un campo de orden más en el paquete. El orden del libro sale del mazo, que no se redistribuye, y el beneficio es menor que el de agrupar por tema.

## Consecuencias
- «Acerca de y licencias» y el README citan el libro y el mazo como referencia.
- Las E2E que suponían 15 lecciones de 10 palabras, o que 爱 era la primera palabra nueva, se actualizan.
- **[Asesor de contenido]** revisa una muestra del reparto y de los títulos, sobre todo los de HSK 5 y 6.
- **Limitación:** el reparto no es oficial. Sale de un mazo de terceros y de una revisión propia contra los libros.
