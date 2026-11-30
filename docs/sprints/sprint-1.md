# Sprint 1. El algoritmo programa repasos y el proyecto se construye solo

- **Rama:** `sprint-1-nucleo` (desde `main` en `borrador-haiku`)
- **Fecha:** 2026-11-30
- **Objetivo (Tabla 5):** entorno, repositorio, integración continua, AGPLv3 y revisión de licencias; núcleo con FSRS tras un puerto; HU-14.
- **Incremento esperado (Tabla 5):** pruebas del núcleo en verde y la medición de la latencia del trazo.

## Punto de partida
El borrador ya traía el núcleo con FSRS-6 tras un puerto, IndexedDB, CI, licencia AGPLv3 y 80 pruebas en verde. La auditoría contra la especificación encontró cinco huecos de este sprint:

| # | Fuente | Hueco |
|---|---|---|
| 1 | Figura 6, ADR-0003 | La prueba de dependencias solo vigilaba el núcleo. La interfaz importaba el envoltorio de Hanzi Writer desde `src/adapters/writing`, aunque en la Figura 6 el lienzo es parte de la interfaz |
| 2 | RF-02, Tabla 14 | No había casos de cambio de día ni de zona horaria. La cola comparaba con el instante exacto, así que una tarjeta que vencía a las 15:00 no aparecía en la sesión de la mañana de ese día |
| 3 | Tabla 14, Figura 3 (nota) | La suma de errores de las palabras de varios caracteres vivía en la interfaz y no tenía pruebas |
| 4 | HU-14 | La latencia se medía con un `MutationObserver` (la primera mutación del DOM, no el resultado), en una sola ronda y sin aproximación a la gama baja. ADR-0002 seguía como propuesta |
| 5 | HU-15 | La CI regeneraba el contenido, pero no comprobaba que coincidiera con el versionado |

## Historias y criterios

| Historia o tarea | Criterio | Verificación | Estado |
|---|---|---|---|
| Núcleo con FSRS tras un puerto | Regla de dependencias en CI (RNF-07) | `tests/architecture/dependency-rule.test.ts`: 9 casos, incluidos interfaz→adaptador y adaptador→interfaz, y el código real de `src` | Cumple |
| Núcleo: RF-02 | Vencidas «cada día» con casos de cambio de día y zona horaria (Tabla 14) | `calendar.test.ts` (México, Shanghái, cambio de horario), `queue.test.ts` (vence más tarde hoy; aprendizaje por hora exacta), `study.test.ts` (23:59 frente a 00:01) | Cumple |
| Núcleo: palabras de varios caracteres | Se califican al terminar el último (nota de la Figura 3) | `word-outcome.test.ts` (incompleta, suma de errores, carácter repetido 爸爸) | Cumple |
| Núcleo: avances coherentes con la cola | «Por repasar» = cola; 30 días de calendario | `progress-overview.test.ts` | Cumple |
| HU-14 | Medición documentada del fin del trazo a su resultado | `tests/e2e/latencia.spec.ts`; `docs/mediciones/hu-14-latencia-del-trazo.md` | Cumple |
| HU-14 | Decisión en el ADR-02 | `docs/adr/0002-…`: aceptada con condición | Cumple |
| CI y licencias | Tipos, lint, pruebas, cobertura y licencias; contenido reproducible | `npm run ci`; `.github/workflows/ci.yml` con `git diff --exit-code -- public/content` | Cumple; el flujo no se ha ejecutado en GitHub porque no hay remoto |
| AGPLv3 | Licencia del código | `LICENSE` (sin cambios) | Cumple |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde (tipos estrictos, lint, pruebas y licencias). Merge local con `--no-ff`: ver la desviación 1 |
| Pruebas | 99 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: líneas 97,9 %, sentencias 98,1 %, funciones 100 %, ramas 87,9 %. La lógica nueva (`calendar`, `word-outcome`, `isDue`) tiene pruebas |
| Sin conexión | `sin-conexion.spec.ts` en verde en los tres perfiles |
| Accesibilidad | Nuevo `accesibilidad.spec.ts`: axe con WCAG 2.2 AA en Inicio, Diccionario, Avances y Cuenta, más un control que verifica que axe detecta un botón sin nombre. Encontró objetivos de 21 px en las lecciones, ya corregidos |
| Privacidad | `sin-conexion.spec.ts`: ninguna petición sale del origen |
| Idioma | Sin textos nuevos de interfaz. `strings.test.ts` en verde |
| Navegadores | 46 E2E en verde y 2 omitidas (el freno de CPU no existe en Firefox), en Chromium de escritorio, Chromium con el Pixel 7 emulado y Firefox de escritorio |

**Tiempos de las E2E:**
- PC de casa (i5-6500): 1,7 min.
- Laptop de desarrollo (Celeron N4500): 9 min.

Desde este sprint, las corridas completas se hacen en la PC de casa.

## Incremento
Lo que funciona al cerrar el sprint y no funcionaba antes:
- La sesión de la mañana ya incluye las tarjetas que vencen más tarde ese día.
- Inicio, Avances y la sesión cuentan lo mismo.
- La regla de dependencias impide que la interfaz importe almacenamiento o planificador.
- La latencia del trazo está medida en dos equipos y tres navegadores, con y sin freno de CPU.

## Desviaciones
1. **Sin solicitud de cambios.** La Tabla 4 pide que el cambio entre por una solicitud de cambios, pero el repositorio no tiene remoto y el autor no ha autorizado crearlo. Se sustituye por el merge local con `--no-ff`, con la CI y las E2E en verde. Queda propuesto como cambio a la especificación (n.º 4).
2. **Sin teléfono de referencia.** HU-14 pide la medición en el teléfono de referencia, pero no hubo uno conectado (`adb devices` vacío). Se midió con aproximaciones sintéticas. La medición física queda como condición del ADR-0002 y se hará al final, con el SDK de Android instalado.
3. **Cobertura de ramas por debajo de 90 %** (87,9 %). La Tabla 2 y la DoD fijan el 90 % sobre líneas, que se cumple con 97,9 %. Las ramas sin cubrir están en `review.ts` (fusión), `replay.ts`, `study.ts`, `session.ts`, `backup.ts` y `word-outcome.ts` (la guarda de un índice fuera de rango). Se atacan cuando se tocan esos módulos: almacenamiento y repasos en el sprint 2, sesión en el 4 y respaldo en el 6.

## Retrospectiva
- **Lo que funcionó:**
  - Escribir primero la prueba con la cita de la especificación sacó a la luz una regla que el documento no define (el día local, ADR-0017). La regla quedó registrada en lugar de implementarse de forma implícita.
  - Correr las E2E en un segundo equipo encontró un defecto de accesibilidad real que en la laptop no aparecía.
- **Lo que no funcionó:**
  - Dos corridas de E2E en paralelo en la misma máquina comparten `dist/` y producen fallos falsos. No se deben lanzar en paralelo.
  - La muestra de 6 trazos era demasiado pequeña para el p95. La medición documentada usa 20.
- **Para el siguiente sprint:**
  - Correr las E2E completas solo en la PC de casa.
  - Autoalojar las fuentes, para que las medidas de la interfaz no dependan del sistema (sprint 3).
  - Empezar el sprint 2 con el esquema de datos de la Tabla 9, porque el guardado atómico (HU-05) depende de él.

## Commits
| Commit | Tipo | Resumen |
|---|---|---|
| `636ff20` | rojo | Regla de dependencias para todas las capas |
| `27932f1` | verde | El lienzo pasa a `src/ui/escritura`; puerto `StrokeSource` |
| `0933d6a` | rojo | Cambio de día, zona horaria y varios caracteres |
| `c35fb49` | verde | `calendar.ts`, `isDue`, `wordOutcome` |
| `3b173bd` | rojo | Avances con día local |
| `38b5015` | verde | Avances con `isDue` y días de calendario |
| `34433ed` | rojo | E2E de latencia con marca y CPU frenada |
| `649edd8` | verde | Marca `memozi:resultado-trazo` en el lienzo |
| `717b451` | ci | Contenido reproducible |
| `2312328` | prueba | axe en las pantallas principales |
| `5d3b0b3` | corrección | Lecciones con objetivos de 48 px |
| `a4a0771`, `16a0304`, `4646870`, `c8c42b5`, `b63d3c4` | docs y prueba | Mediciones, ADR, matriz, proceso |
