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
| 6 | Agregar un botón de **pista** que muestre solo el siguiente trazo | HU-02 (pista al tercer error); Tabla 8 | Usa el mismo resaltado que la pista automática. En la etapa evaluada cuenta como pista y califica «otra vez» (Tabla 8) |
| 7 | Quitar Deshacer | Penpot; ADR-0021, regla 4 | ADR nuevo que revise el ADR-0021. Sin Deshacer no hay forma de borrar errores |
| 8 | Agregar un botón para abrir el diccionario desde la sesión | HU-10; Figura 1 (navegación) | **Decisión del autor:** en el repaso, el diccionario muestra el carácter que se está evaluando. Propuesta: abrirlo en la etapa evaluada cuenta como pista, y al volver se regresa al mismo trazo |

Los puntos 4 a 8 cambian las herramientas del lienzo de Penpot (Deshacer, Ver trazos, Pinyin y Audio) por: Ver trazos solo con el carácter dibujado, Pista, Diccionario y Audio, que sigue pendiente de HU-18. Se registran en un ADR que sustituye las reglas 3 a 5 del ADR-0021, y la propuesta n.º 12 se actualiza al implementarlos.
