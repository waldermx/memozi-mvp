# ADR-0001. Local primero

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
La práctica debe funcionar sin conexión (RNF-01) y la versión gratuita no debe usar servidor, para no generar costo por usuario ni recabar datos personales (RNF-05).

## Decisión
El progreso se guarda en IndexedDB del propio dispositivo. El servidor de sincronización, cuando exista en la fase de suscripción, solo replica los datos.

## Consecuencias
- Costo cero por usuario gratuito y ningún dato personal recabado en la versión gratuita.
- El progreso puede perderse si se borra el navegador o se pierde el teléfono. Se mitiga con el respaldo por archivo (HU-12) y, después, con la sincronización.
- La sincronización exige un modelo de datos que evite conflictos (ADR-0004 y ADR-0007).
