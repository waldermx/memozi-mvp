# ADR-0005. Calificación derivada del trazo

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El estudiante no debe autoevaluarse. FSRS admite cuatro calificaciones, pero no hay datos de uso que justifiquen separarlas.

## Decisión
Solo dos calificaciones, «otra vez» (FSRS Again) y «bien» (FSRS Good), según la regla de la Tabla 6 del diseño. El núcleo implementa esa regla como función pura.

## Consecuencias
- Más sencillo y menos preciso. Se revisará con datos de uso.
