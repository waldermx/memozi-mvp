# ADR-0008. Netlify primero y VPS con la suscripción

- **Estado:** Aceptada
- **Fecha:** 2026-11-27
- **Precisada por:** ADR-0053 (2026-12-05): la suscripción es trabajo futuro, condicionado a la adopción

## Contexto
La versión gratuita solo necesita archivos estáticos. La sincronización necesita un proceso activo.

## Decisión
Netlify (PaaS) para el sitio y la PWA. VPS de Contabo con Docker (IaaS) desde la suscripción.

## Consecuencias
- Sin costo fijo antes de cobrar. El mantenimiento del VPS queda a cargo del autor.
