# ADR-0040. Reservada: tableta y escritorio como en Penpot

- **Estado:** Reservada (sin decisión). El número no se reutiliza.
- **Fecha:** 2026-12-03 (cierre del sprint 7)

## Contexto
El plan del sprint 7 (`docs/sprints/sprint-7-plan.md`, hoy en `docs/sprints/sprint-7.md`; punto 5 del alcance y punto 6 del orden por riesgo) reservó este número para la decisión B9: llevar a la app los diseños de tableta y escritorio de Penpot y comparar las capturas de las pruebas E2E contra Penpot, pantalla por pantalla. El sprint terminó sin hacerlo. Los ADR siguientes (0041 a 0049) ya estaban numerados, así que el hueco se deja marcado en lugar de renumerar.

## Decisión
- El número 0040 queda reservado para esa decisión. Hoy no hay ninguna.
- La app usa un solo diseño: el de teléfono (390 px). En pantallas anchas lo centra con un ancho máximo (`@media (min-width: 40rem)` en `src/styles.css`).
- B9 pasa a `docs/pendientes.md`.

## Consecuencias
- La revisión del 2026-12-03 (H-11) ya no ve un hueco sin explicar en la numeración.
- Si se retoma B9, su ADR usa este número y cambia el estado de este archivo.
