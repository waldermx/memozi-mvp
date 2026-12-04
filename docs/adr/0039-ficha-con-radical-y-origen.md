# ADR-0039. Ficha con el radical, su significado y el «Origen» del carácter

- **Estado:** Aceptada (sprint 7, 2026-12-01)
- **Fecha:** 2026-12-01
- **Precisa:** ADR-0006 (paquete de contenido), ADR-0037 (glosas escritas con IA), RNF-09 (licencias)
- **Implementa:** B1 y B2 de la tabla de diferencias con Penpot (plan del sprint 7)

## Contexto
La ficha de Penpot muestra, por cada carácter, el radical con su significado y un apartado «Origen» con «Leer más». La app ya guarda el radical de cada carácter (`dictionary.txt` de Make Me a Hanzi, LGPL-3.0), pero no su significado ni el origen.

**Datos medidos el 2026-12-01** sobre los 2 632 caracteres de HSK 1 a 6:
- Usan 239 radicales distintos. CC-CEDICT tiene entrada para 226; las 13 restantes son formas variantes (礻, 钅, 阝, ⺼…) de un radical que sí tiene entrada.
- 2 439 caracteres traen etimología con pista (`etymology.hint`): 541 de los 618 de HSK 1 a 3. Las pistas son cortas: 17 caracteres de media y 95 como máximo, en inglés. El tipo es `pictophonetic` (1 609), `ideographic` (727) o `pictographic` (120). Los pictofonéticos traen además su parte semántica y su parte fonética.

## Decisión
1. **Significado del radical.** Va en `content/data/radicales.psv` (`radical|significado`), en español y en pocas palabras («agua», «mano», «corazón»). Es un borrador escrito con IA (el mismo modelo del ADR-0037) a partir de la definición de CC-CEDICT. Para las 13 variantes se usa la entrada de su forma plena (礻 → 示, 钅 → 金, ⺼ → 肉, 阝 → 阜 y 邑…), así toda la tabla sale de una sola fuente. La fuente se declara en la cabecera de la tabla. Licencia CC BY-SA 4.0, la de CC-CEDICT.
2. **Origen.** Va en `content/data/origen.psv` (`caracter|pista`), con la pista de Make Me a Hanzi traducida al español con IA. Licencia LGPL-3.0 o posterior, la de su fuente (plan del sprint 7). El tipo, la parte semántica y la parte fonética salen de `dictionary.txt` sin traducir: el tipo es una etiqueta de la interfaz («Pictograma», «Ideograma», «Pictofonético»).
3. **Script.** `content/scripts/borrador-fichas.ts` pide las dos tablas al modelo por OpenRouter, en lotes, valida cada respuesta (una línea por elemento, sin chino en el significado del radical) y guarda la respuesta en `content/sources/fichas-borrador/`. Como las glosas, no corre en `content:build`.
4. **Paquete.** Cada carácter de `caracteres.json` agrega `radicalMeaning` y, si tiene pista, `etymology` (`type`, `hint` en español y, si es pictofonético, `semantic` y `phonetic`). El esquema sigue en 1. El generador falla si a un radical usado le falta significado o si a un carácter con pista le falta su traducción.
5. **Ficha.** Una tarjeta «Caracteres» lista cada carácter de la palabra con:
   - el radical y su significado («Radical 氵 · agua»);
   - el «Origen»: el tipo y, si es pictofonético, «氵 aporta el significado y 青 el sonido», seguidos de la pista;
   - «Leer más» solo cuando el origen pasa de 140 caracteres. El botón usa `aria-expanded`.
   - Sin pista, el «Origen» no se muestra. Le pasa a 永, el ejemplo de Penpot, y en HSK 1 a 11 caracteres como 七, 的 y 有.
   - Una palabra con un carácter repetido (妈妈) lo muestra una sola vez.
6. **Acerca de y licencias** agrega las dos tablas con su licencia.

## Alternativas descartadas
- **Mostrar la pista en inglés.** La app es en español (RNF-06).
- **Escribir el origen a mano.** Son 2 439 caracteres. El borrador con IA queda marcado como tal, igual que las glosas de HSK 4 a 6.
- **Traducir el significado del radical en la app.** Necesitaría un servicio de red (RNF-05).

## Consecuencias
- `caracteres.json` crece unos 60 KB en HSK 1 a 3. Se mide al regenerar.
- **[Autor]** revisa una muestra de los significados de radical y de los orígenes.
- **Pruebas:** unitarias de las tablas y del paquete; E2E de la ficha de 好 (ideograma, radical 女), de 喝 (pictofonético: 口 y 曷) y de 七, que no tiene pista y no muestra «Origen».
