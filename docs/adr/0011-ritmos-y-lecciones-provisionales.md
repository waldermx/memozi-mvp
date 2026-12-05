# ADR-0011. Ritmos de estudio y lecciones de 10 palabras (valores provisionales)

- **Estado:** Propuesta (implementada en el sprint 1; espera la ratificación del autor) y después **sustituida**: los ritmos los fija el [ADR-0028](0028-ajustes-y-punto-de-partida.md) y las lecciones, el [ADR-0038](0038-lecciones-por-tema-del-standard-course.md). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-27

## Contexto
El diseño exige tres ritmos (relajado, estándar, intensivo) que fijan el límite de palabras nuevas por sesión (HU-03, RF-13), y que las 150 palabras de HSK 1 se agrupen por lección (HU-01). No fija los números.

## Decisión
- Palabras nuevas por sesión: relajado 5, estándar 10, intensivo 20 (`src/domain/settings.ts`).
- Lecciones: bloques consecutivos de 10 palabras en el orden de la lista oficial de HSK 1, es decir 15 lecciones (`content/scripts/build-content.ts`).

## Consecuencias
- Son valores de partida. Se revisan con datos de uso o con el diseño de Penpot cuando esté disponible; cambiarlos no altera el progreso, porque el ritmo solo se aplica a la siguiente sesión.
- Si el diseño define lecciones con otra agrupación, el cambio ocurre en el generador y se refleja en el paquete.

## Revisión del sprint 2 (2026-11-30)
- Con HSK 2 y 3 (ADR-0019), las lecciones se numeran dentro de cada nivel: 15, 15 y 30.
- Se mantienen los bloques de 10 en el orden de la lista oficial, que es alfabético por pinyin. Agrupar por tema o por dificultad de escritura es una decisión pedagógica del autor y del asesor de contenido, no de implementación. Por eso no se cambió: queda como propuesta n.º 7 en «Cambios propuestos a la especificación». Cambiar el criterio solo toca el generador y el paquete, no el progreso guardado.
- Penpot propone ritmos de 5, 10 y 15 palabras nuevas. Este ADR fija 5, 10 y 20. Se resuelve en el sprint de ajustes (5).


## Revisión del sprint 4 (2026-11-30)
- El límite de palabras nuevas pasa a ser **por día local**, no por sesión (ADR-0026, decisión del autor).

## Revisión del sprint 5 (2026-11-30)
- Los ritmos pasan a **5, 10 y 15** palabras nuevas por día, los de Penpot (decisión del autor; ADR-0028, propuesta n.º 9). Las lecciones no cambian.

## Revisión del 2026-12-01
- El autor decidió agrupar las lecciones **por tema**, como los libros de HSK, al contestar la propuesta n.º 7 de «Cambios propuestos a la especificación». Sustituye los bloques de 10 en el orden de la lista (alfabético por pinyin).
- Falta definir los temas y repartir las 595 palabras de HSK 1-3 con el asesor de contenido; hasta entonces el generador sigue igual. El cambio toca `content/scripts/build-content.ts` y los paquetes, no el progreso guardado (es por palabra).

## Revisión del sprint 7 (2026-12-01)
- Las lecciones por tema quedan definidas en el **ADR-0038**: una por lección del HSK Standard Course (15, 15, 20, 20, 36 y 40), sin partir, con un reparto y unos títulos propios en `content/data/lecciones/`. Sustituyen los bloques de 10.
