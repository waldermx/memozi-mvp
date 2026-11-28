# ADR-0010. Versión del algoritmo: FSRS-6 mediante la API heredada de ts-fsrs

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El diseño (apartado 3.4) adopta FSRS sin fijar versión. ts-fsrs 6.0.1 trae una API nueva (`DefaultScheduler`, asíncrona, con FSRS-7 por defecto) y mantiene como obsoleta la API con `fsrs()`, `createEmptyCard()` y `next()`. Cambiar de versión de algoritmo altera la programación de todas las tarjetas.

## Decisión
El adaptador usa `fsrs()`, que trae 21 pesos (FSRS-6), y lo deja documentado. La regla `no-deprecated` se desactiva solo en `src/adapters/scheduling/ts-fsrs-scheduler.ts`, con su motivo. Si se migra a FSRS-7, el cambio ocurre solo en ese adaptador y se registra en un ADR nuevo que sustituya a este.

## Consecuencias
- La programación es reproducible y estable mientras el adaptador no cambie.
- La API obsoleta puede retirarse en una versión futura de ts-fsrs; eso obligará a migrar, con su propio ADR.
- Coincide con el requisito de que el algoritmo esté detrás de un puerto (ADR-0003).
