# ADR-0048. El significado del carácter por separado en la ficha

- **Estado:** Aceptada (sprint 7, 2026-12-02)
- **Fecha:** 2026-12-02
- **Precisa:** ADR-0006 (paquete de contenido), ADR-0037 (glosas escritas con IA), ADR-0039 (ficha con radical y «Origen»), RNF-09 (licencias)
- **Implementa:** pedido n.º 37 del autor (2026-12-02)

## Contexto
El pedido n.º 37 del autor completa la ficha que abrió el ADR-0039: por cada carácter quiere ver también **qué significa el carácter solo**, no solo el significado de la palabra que lo contiene. Hoy la ficha muestra la palabra con su pinyin y su glosa, y por cada carácter el radical con su significado y el «Origen»; el carácter suelto no tiene glosa propia.

**Datos medidos el 2026-12-02** sobre los 2 632 caracteres de HSK 1 a 6 (618 de HSK 1 a 3): los 2 632 tienen entrada propia de un carácter en CC-CEDICT, así que la tabla se puede escribir de una sola fuente, como la de los radicales. El significado del carácter solo no siempre coincide con el de la palabra (学 es «estudiar» y 学生 es «estudiante»), y hay caracteres sin significado aislado claro (子 como sufijo), que necesitan una glosa corta y no una traducción literal.

## Decisión
1. **Tabla.** Va en `content/data/significados.psv` (`caracter|significado`), en español de México, con hasta tres acepciones separadas por «; » y 60 caracteres como máximo. Es un borrador escrito con Claude Code (Haiku) a partir de la definición de CC-CEDICT del carácter, no de la palabra. La fuente y la licencia (CC BY-SA 4.0, la de CC-CEDICT) se declaran en la cabecera de la tabla.
2. **Script.** `content/scripts/borrador-fichas.ts` pide la tercera tabla al modelo en lotes de 60, valida cada respuesta (una línea por carácter, sin chino y sin pinyin en la glosa, 60 caracteres como máximo) y guarda la respuesta en `content/sources/fichas-borrador/significados/`. Como las otras dos tablas, no corre en `content:build`.
3. **Paquete.** Cada carácter de `caracteres.json` agrega `meaning`. El generador falla si a un carácter usado le falta su significado. El esquema sigue en 1.
4. **Ficha.** La tarjeta «Caracteres» muestra el significado como primera línea del carácter, antes del radical y del «Origen»: «Significado estudiar». Sin significado, se muestran los demás datos que estén disponibles.
5. **Acerca de y licencias** menciona la tabla nueva con su licencia y el aviso de que es un borrador escrito con IA pendiente de revisión.

## Alternativas descartadas
- **Usar la glosa de la palabra como significado del carácter.** Confunde: la palabra es el contexto y el carácter suelto se ve distinto, que es justo lo que el autor quiere distinguir.
- **Deducir el significado del carácter en la app** a partir de la glosa de la palabra o de un diccionario en línea. Necesitaría red (RNF-05) y no siempre hay una correspondencia clara.
- **Traducir todas las acepciones de CC-CEDICT.** Son largas y con notas gramaticales; no caben en la tarjeta ni se leen de un vistazo.
- **Escribir la tabla a mano.** Son 2 632 caracteres; el borrador con IA queda marcado como tal, igual que las glosas y el «Origen».

## Consecuencias
- `caracteres.json` crece al agregar los significados.
- **[Autor]** revisa una muestra de los 2 632 significados.
- **Pruebas:** unitarias de la tabla y del paquete; E2E de la ficha de 好 y de 七, que ahora muestran «Significado …».
