# ADR-0009. Sin analítica ni rastreo

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
Privacidad (RNF-05), requisitos de F-Droid y alcance de la ley de datos personales.

## Decisión
Ninguna librería de analítica ni servicio de terceros en la aplicación. Las fuentes tipográficas y el contenido se sirven desde el propio dominio.

## Consecuencias
- Las métricas del proyecto se obtienen fuera de la aplicación.
- La prueba de extremo a extremo registra el tráfico de red y falla si sale a otro dominio (RNF-05).
