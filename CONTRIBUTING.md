# Cómo contribuir a MemoZi

1. Lee [`docs/adr/`](docs/adr/README.md) antes de proponer un cambio de arquitectura. Una decisión nueva va en un ADR nuevo; no se edita una decisión aceptada para cambiarla.
2. Trabaja por historias pequeñas. Primero un commit `test(...)` con la prueba en rojo; después el commit que la pone en verde.
3. Usa Conventional Commits.
4. Antes de abrir una solicitud de cambios, corre `npm run ci` y `npm run test:e2e`. Los dos deben pasar.
5. El núcleo (`src/domain`, `src/application`) no importa la interfaz, los adaptadores ni librerías externas. La prueba de arquitectura falla si lo haces.
6. Todo texto en español va en `src/i18n/es.ts`. La prueba de RNF-10 falla si escribes texto en `src/ui`.
7. No añadas analítica ni peticiones a terceros (ADR-0009). La prueba de extremo a extremo de privacidad falla si lo haces.
8. Idioma de los identificadores (N-13 de la revisión del 2026-12-04):
   - el núcleo (`src/domain`, `src/application`), los adaptadores, los formatos guardados (IndexedDB, respaldo) y los mensajes de `Error` de `src/` van en inglés (H-23);
   - la interfaz (`src/ui`), sus controladores y las claves de `src/i18n/es.ts` van en español, como las pantallas de Penpot. Los nombres en inglés que ya hay en `src/ui` (`startApp`, `fichaView`) no se renombran solo por esta regla;
   - los documentos, los ADR, los comentarios y los mensajes de commit van en español.

   Quedan dos excepciones heredadas, sin renombrar porque cambian datos guardados: el campo `origen: 'omitida'` de los repasos (H-19, pendiente n.º 39) y las claves `agregadas` y `etapas` de `meta`. Se renombran juntas cuando haya un formato de respaldo 5 con migración.
