# Cómo contribuir a MemoZi

1. Lee [`docs/adr/`](docs/adr/README.md) antes de proponer un cambio de arquitectura. Una decisión nueva va en un ADR nuevo; no se edita una decisión aceptada para cambiarla.
2. Trabaja por historias pequeñas. Primero un commit `test(...)` con la prueba en rojo; después el commit que la pone en verde.
3. Usa Conventional Commits.
4. Antes de abrir una solicitud de cambios, corre `npm run ci` y `npm run test:e2e`. Los dos deben pasar.
5. El núcleo (`src/domain`, `src/application`) no importa la interfaz, los adaptadores ni librerías externas. La prueba de arquitectura falla si lo haces.
6. Todo texto en español va en `src/i18n/es.ts`. La prueba de RNF-10 falla si escribes texto en `src/ui`.
7. No añadas analítica ni peticiones a terceros (ADR-0009). La prueba de extremo a extremo de privacidad falla si lo haces.
