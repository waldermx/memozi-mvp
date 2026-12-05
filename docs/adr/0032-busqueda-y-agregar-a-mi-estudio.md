# ADR-0032. Búsqueda con ü y relevancia, y «agregar a mi estudio»

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 5)
- **Implementa:** la búsqueda de HU-10 (RF-12) y la excepción de la Tabla 7 («salvo que el estudiante la agregue a su estudio»)

## Contexto
La búsqueda del borrador (`src/domain/search.ts`) acepta el carácter, el pinyin sin tonos y el español, pero tiene tres huecos:
- **La ü.** Los teclados de pinyin la escriben como `v` (`lv`, `nv`) o como `u:`. Buscar `nv` no encontraba 女儿 (nǚ ér), y en el catálogo hay cuatro palabras con ü.
- **El español.** Se buscaba como subcadena, así que «te» encontraba «este» y «noche».
- **El orden.** Con una búsqueda, los resultados seguían agrupados por lección, y una coincidencia exacta podía quedar debajo de veinte parciales.

La Tabla 7 dice que practicar desde la ficha no altera la programación, «salvo que el estudiante la agregue a su estudio». Esa acción no existía.

## Decisión
1. **Pinyin.**
   - `v` y `u:` se leen como ü, y la ü sin tono se compara como `u`, de modo que `lv`, `lu:`, `lü` y `lu` encuentran 绿 (lǜ).
   - Siguen ignorándose los tonos, los números de tono, los espacios y las mayúsculas.
2. **Español.** La consulta tiene que coincidir con el inicio de una palabra de la definición: «escuch» encuentra «escuchar», pero «te» ya no encuentra «este».
3. **Relevancia** (`searchRank`), de mayor a menor:
   - carácter o pinyin exactos;
   - el pinyin empieza con la consulta;
   - una palabra de la definición es la consulta completa;
   - el resto.

   Con algo en el buscador, el diccionario muestra una sola lista, «Resultados», ordenada así. Sin búsqueda vuelve la agrupación por lección (HU-01).
4. **«Agregar a mi estudio».**
   - Una palabra sin tarjeta muestra este botón en su ficha.
   - Agregarla la pone al frente de las palabras nuevas (`prioritize`), dentro del cupo diario (ADR-0026). La lista se guarda en `meta` y la palabra sale de ella cuando ya tiene tarjeta.
   - Practicar sigue sin registrar nada (ADR-0015).

## Alternativas descartadas
- **Buscar el español como subcadena.** Es lo que había; da demasiados resultados irrelevantes con consultas cortas.
- **Mantener la agrupación por lección al buscar.** Separa los resultados exactos de los parciales sin ninguna razón.
- **Que «agregar» se salte el cupo diario.** Es una forma de elegir qué aprender, no de aprender más; para eso está «Aprender caracteres nuevos» (ADR-0026).

## Consecuencias
- Las palabras agregadas no viajan en el respaldo (la lista vive en `meta`, igual que la fecha del último respaldo). Cuando se empiezan, su repaso sí viaja.
- Se propone precisar HU-10: «la búsqueda acepta la ü escrita como v» (propuesta n.º 19).
