# ADR-0011. Ritmos de estudio y lecciones de 10 palabras (valores provisionales)

- **Estado:** Propuesta
- **Fecha:** 2026-11-27

## Contexto
El diseño exige tres ritmos (relajado, estándar, intensivo) que fijan el límite de palabras nuevas por sesión (HU-03, RF-13), y que las 150 palabras de HSK 1 se agrupen por lección (HU-01). No fija los números.

## Decisión
- Palabras nuevas por sesión: relajado 5, estándar 10, intensivo 20 (`src/domain/settings.ts`).
- Lecciones: bloques consecutivos de 10 palabras en el orden de la lista oficial de HSK 1, es decir 15 lecciones (`content/scripts/build-content.ts`).

## Consecuencias
- Son valores de partida. Se revisan con datos de uso o con el diseño de Penpot cuando esté disponible; cambiarlos no altera el progreso, porque el ritmo solo se aplica a la siguiente sesión.
- Si el diseño define lecciones con otra agrupación, el cambio ocurre en el generador y se refleja en el paquete.
