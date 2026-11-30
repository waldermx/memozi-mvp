# Pendientes

Pedidos del autor que todavía no entran en un sprint. Cada uno se mueve al `docs/sprints/sprint-N.md` que lo implemente y se borra de aquí.

## Revisión del autor del sprint 3 (2026-11-30)

| # | Pedido | Fuente afectada | Qué implica |
|---|---|---|---|
| 1 | En las palabras de dos o más caracteres, la animación del orden muestra los caracteres uno por uno, no todos a la vez | Presentación, ficha y Ver trazos | Encadenar las animaciones de `mountAnimated`; el resto del lienzo no cambia |
| 2 | La interfaz se adapta a cualquier tamaño de pantalla | RNF-04; las nueve pantallas de `pantallas.spec.ts` | Medir el lienzo, la tarjeta de presentación, la ficha y el diccionario en los nueve tamaños, de 320×568 a 1920×1080, y ampliar la prueba a todas las pantallas |
| 3 | En el diccionario solo se desplazan las palabras; el título, la búsqueda y los filtros se quedan fijos | HU-01, Penpot «Diccionario» | La lista de lecciones es el único contenedor con desplazamiento |
| 4 | Quitar el botón Pinyin del lienzo | Penpot (cuatro herramientas); ADR-0021, regla 5 | ADR nuevo que revise el ADR-0021 |
| 5 | Quitar Ver trazos cuando no hay carácter dibujado (lienzo en blanco y repaso). Se queda en la guía y el contorno | **HU-02**: «Se puede ver la animación del orden de los trazos»; ADR-0021, regla 3 | Propuesta n.º 12 a la especificación |
| 6 | Agregar un botón de **pista** que muestre solo el siguiente trazo | HU-02; **Tabla 6** y Figura 3 (hoy: un error o una pista dan «otra vez») | **Decisión del autor (ADR-0023):** la pista solo baja un poco la calificación, a «difícil» (`Rating.Hard` de FSRS), igual que uno o dos errores en un carácter. Tres errores o más en un carácter dan «otra vez». `Grade` agrega `hard` a `again` y `good` |
| 7 | Quitar Deshacer | Penpot; ADR-0021, regla 4 | ADR nuevo que revise el ADR-0021. Sin Deshacer no hay forma de borrar errores |
| 8 | Agregar un botón para abrir el diccionario desde la sesión | HU-10; Figura 1; Tabla 6 | **Decisión del autor:** en la etapa evaluada, abrir el diccionario cuenta como **no saber** la palabra y la califica «otra vez». Se explica al inicio de la sesión y, cada vez, un modal pregunta si está seguro antes de abrirlo. Al volver se regresa al mismo trazo. En la guía y el contorno no se califica y no pregunta |
| 9 | Durante la animación del carácter terminado, antes de pasar al siguiente, un mensaje dice si salió bien, con pista o «otra vez» | Tabla 6; HU-04 («se muestra la fecha del próximo repaso») | Usa la región de mensajes (ADR-0022) con el tono que corresponda. En la etapa evaluada puede incluir la fecha del próximo repaso, que HU-04 pide y aún falta |
| 10 | Indicar claramente en la interfaz si la palabra está en **aprendizaje** o en **repaso**. Una misma sesión puede tener las dos | Figura 3 (las dos ramas); Penpot «Aprendizaje» y «Repaso» | Una etiqueta visible y con texto en la barra superior de la sesión, no solo el rótulo de la etapa ni solo el color |
| 11 | Al terminar un carácter, en aprendizaje o en repaso, la sesión pasa a otro carácter, para no escribir el mismo tres o cuatro veces seguidas | Figura 3 y §3.4 (etapas seguidas); ADR-0018 (contorno y lienzo al reaprender) | Propuesta n.º 14. Cada etapa es un turno en la cola, y la palabra vuelve detrás de otras. Con una sola palabra en la sesión, se repite |

Los puntos 4 a 8 cambian las herramientas del lienzo de Penpot (Deshacer, Ver trazos, Pinyin y Audio) por: Ver trazos solo con el carácter dibujado, Pista, Diccionario y Audio, que sigue pendiente de HU-18. Se registran en un ADR que sustituye las reglas 3 a 5 del ADR-0021 y cambia la Tabla 6 (pista o pocos errores → «difícil»; tres errores o el diccionario → «otra vez»), y la propuesta n.º 12 se actualiza al implementarlos. La calificación ya está decidida en el ADR-0023 (propuesta n.º 13).

Todo esto entra en el sprint 4 («Una sesión de repaso completa»), junto con HU-03, HU-04, HU-07 y la verificación de HU-06.

## Ideas del autor (sin sprint asignado)

| # | Idea | Fuente afectada | Qué implica |
|---|---|---|---|
| I-1 (2026-11-30) | Soporte para **HSK 2.0** (el actual) y **HSK 3.0 versión 2026**, a elegir | RF-15; ADR-0019; alcance de la tesis («HSK 1-3»); Avances; punto de partida de Penpot | El usuario elige un estándar en la configuración. El catálogo, las lecciones y los niveles salen de ese estándar. El estado de FSRS es **por palabra**, no por estándar, así que cambiar de estándar no pierde avances: una palabra ya aprendida sigue aprendida aunque cambie de nivel. Hay tres listas en juego: HSK 2.0 (150/150/300 palabras), el estándar de 2021 (GF0025-2021, 500/772/973) y el **programa de 2026** (publicado por el CLEC el 15-nov-2025, primer examen 13-dic-2026; HSK 1 ≈ 300 y HSK 3 ≈ 1 000 acumuladas según fuentes secundarias, HSK 2 sin cifra confiable). **Falta:** conseguir la lista oficial de 2026 y una copia con licencia abierta que se pueda fijar por hash (ADR-0013); revisar si complete-hsk-vocabulary ya la trae. Requiere un ADR que revise el ADR-0019 y decidir con la asesora si el alcance de la tesis cambia o si 3.0 queda como trabajo futuro |
