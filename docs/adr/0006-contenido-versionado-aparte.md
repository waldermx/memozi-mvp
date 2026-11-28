# ADR-0006. Contenido versionado aparte del código

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
Los datos lingüísticos tienen licencias propias: Make Me a Hanzi (LGPL) y CC-CEDICT (CC BY-SA 4.0). Deben poder actualizarse sin publicar código.

## Decisión
El paquete de contenido es un JSON generado por `content/scripts/build-content.ts` a partir de las fuentes, con sus archivos de licencia y una versión. El proceso es reproducible: la misma entrada produce la misma salida.

## Consecuencias
- Se actualiza sin cambiar el código de la aplicación.
- La revisión de licencias (RNF-09) se hace sobre el paquete y sobre el código.
