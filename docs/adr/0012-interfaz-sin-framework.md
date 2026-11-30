# ADR-0012. Interfaz en TypeScript con DOM nativo, sin framework

- **Estado:** Sustituida por el [ADR-0020](0020-componentes-de-penpot-en-dom-nativo.md) (sprint 3)
- **Fecha:** 2026-11-27

## Contexto
El diseño visual está en Penpot, cuyas herramientas no estaban conectadas en esta sesión (ver la bitácora). Elegir un framework de interfaz antes de tener los componentes del diseño añadiría dependencias que quizá no se necesiten. La interfaz del MVP tiene pocas pantallas.

## Decisión
La interfaz usa TypeScript y el DOM nativo con un ayudante mínimo (`src/ui/dom.ts`). Todo el texto sale de `src/i18n/es.ts` (RNF-10). Los textos de la interfaz nunca se insertan como HTML sin escapar (RNF-11).

## Consecuencias
- Cero dependencias de interfaz y pruebas rápidas.
- Si el diseño de Penpot requiere componentes reutilizables, se reevalúa con un ADR que sustituya a este.
- El estilo visual de `src/styles.css` es provisional.
