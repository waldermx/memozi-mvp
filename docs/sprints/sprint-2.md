# Sprint 2. El contenido y el progreso viven en el dispositivo

- **Rama:** `sprint-2-contenido-progreso` (desde `main` en `sprint-1`)
- **Fecha:** 2026-11-30
- **Objetivo (Tabla 5):** HU-15, HU-05 y los datos de HU-01; HSK 2 y 3 (RF-15) si alcanza.
- **Incremento esperado (Tabla 5):** PWA mínima que lista las palabras sin conexión.

## Punto de partida
El borrador ya generaba el paquete de HSK 1 y guardaba el progreso en IndexedDB. La auditoría contra la Tabla 9, HU-05 y la Tabla 15 encontró estos huecos:

| # | Fuente | Hueco |
|---|---|---|
| 1 | HU-05, RNF-06 | El repaso y la tarjeta se guardaban en dos transacciones. Un cierre entre las dos dejaba un repaso sin su tarjeta recalculada |
| 2 | §4.3 | Cada palabra terminada leía el registro completo de repasos para recalcular una sola tarjeta. El tiempo crece con el historial |
| 3 | Tabla 9, Sesión | La sesión no se guardaba |
| 4 | Tabla 9, Ajustes; §4.4 | Los ajustes no tenían fecha por campo, así que no se podían fusionar como pide la sincronización. Al importar un respaldo solo se copiaban si no había ajustes locales |
| 5 | Tabla 9, Tarjeta | La tarjeta no guardaba la etapa de ayuda, y la especificación no dice qué es (ADR-0018) |
| 6 | Tabla 9, Repaso; Tabla 7 | El identificador del dispositivo y la fecha del último respaldo vivían en `localStorage`, aparte del progreso |
| 7 | RF-15 | Solo existía HSK 1 |
| 8 | Tabla 15, criterio 2 | La agrupación por lección vivía en la interfaz, sin prueba unitaria, y no había una E2E de la lista |

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| HU-05 | Cada repaso se guarda al terminar la palabra | `study.test.ts`: una sola escritura `recordReview` | Cumple |
| HU-05, RNF-06 | Un cierre forzado pierde, a lo sumo, la palabra en curso | `indexeddb-progress.test.ts`: si la tarjeta no se puede guardar, la transacción se aborta y tampoco queda el repaso | Cumple |
| HU-05 | Al reabrir, también sin conexión, el progreso sigue ahí | `sin-conexion.spec.ts`; migración del esquema v1 al v2 sin pérdida (`indexeddb-progress.test.ts`) | Cumple |
| Tabla 9 | Tarjeta con etapa de ayuda, Sesión, Ajustes con fecha por campo | `help-stage.test.ts`, `replay.test.ts`, `session-record.test.ts`, `session-use-cases.test.ts`, `settings.test.ts` | Cumple |
| §4.4 | Ajustes: gana el cambio más reciente de cada campo | `settings.test.ts` (conmutativa, con desempate), `backup-use-cases.test.ts` (importar fusiona) | Cumple |
| HU-15 | Cada carácter con datos de trazo; la generación falla si falta alguno; el paquete lleva las licencias | `content-build.test.ts`, `content-package.test.ts` (tres niveles) | Cumple |
| RF-15 | HSK 2 y 3 con el mismo proceso | 147 y 298 palabras validadas contra la lista de referencia, CC-CEDICT y Make Me a Hanzi (ADR-0019) | Cumple; las glosas esperan la revisión del autor |
| HU-01 | Palabras agrupadas por lección, con forma, pinyin y español, sin conexión | `lessons.test.ts`, `diccionario.spec.ts` («lista las palabras de los tres niveles…»), `sin-conexion.spec.ts` | Cumple |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde (tipos estrictos, lint, pruebas, cobertura y licencias). Merge local con `--no-ff` (propuesta n.º 4) |
| Pruebas | 144 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: líneas 98,0 %, sentencias 98,2 %, funciones 100 % y ramas 92,2 %. Las ramas pasan del 90 %, que era la desviación 3 del sprint 1 |
| Sin conexión | `sin-conexion.spec.ts` en verde en los tres perfiles, ahora con los tres paquetes precacheados |
| Accesibilidad | `accesibilidad.spec.ts` en verde. Sin pantallas nuevas |
| Privacidad | Ninguna petición sale del origen. Los datos del dispositivo dejan `localStorage` y pasan a IndexedDB |
| Idioma | Textos nuevos en `es.ts` («HSK {nivel} · Lección {n}», «Palabras de HSK 1 a 3»). `strings.test.ts` en verde |
| Licencias | Licencia MIT de complete-hsk-vocabulary dentro de cada paquete. Glosas bajo CC BY-SA 4.0 |
| Navegadores | 49 E2E en verde y 2 omitidas, en la PC de casa (2,0 min) |

## Incremento
- El repaso y la tarjeta se guardan juntos o no se guarda ninguno.
- Terminar una palabra ya no lee todo el historial.
- La sesión se guarda, también si el estudiante sale a mitad.
- Los ajustes se pueden fusionar entre dispositivos.
- Una palabra que nunca se escribió bien de memoria vuelve con contorno.
- El diccionario lista 595 palabras de HSK 1 a 3, en 60 lecciones, sin conexión.

## Decisiones
- **ADR-0018** (propuesta): la etapa de ayuda se deriva de los repasos. Guía si no hay repasos; contorno si nunca hubo un «bien»; lienzo en blanco si hubo al menos uno.
- **ADR-0019:** HSK 2 y 3 con la lista de complete-hsk-vocabulary fijada por commit y SHA-256, y glosas en borrador declaradas en su fuente.
- **ADR-0011** revisado: las lecciones se numeran por nivel. El criterio pedagógico queda para el autor.
- Propuestas a la especificación n.º 6 a 9.

## Desviaciones
1. **Las lecciones no se rediseñaron.** El plan de la auditoría proponía lecciones temáticas. Al implementarlo, quedó claro que el criterio de agrupación es pedagógico y le corresponde al autor (propuesta n.º 7). Se dejaron los bloques de 10 en el orden de la lista.
2. **Las glosas de HSK 2 y 3 no están revisadas.** Son un borrador declarado (ADR-0019). RF-15 se da por cumplido en su proceso de datos, pero la calidad de las glosas depende de la revisión del autor.
3. **El caso de las frases se agregó junto con su implementación.** La validación de frases que CC-CEDICT no registra completas (打篮球) apareció al generar HSK 2. Su prueba entró en el mismo commit que la implementación, no en un commit rojo aparte.

## Retrospectiva
- **Lo que funcionó:**
  - Separar lo que calcula el planificador (`ScheduleState`) de lo que agrega el recálculo (la etapa de ayuda). Cambiar de algoritmo no toca la etapa.
  - Validar las tablas contra una lista de referencia fijada encontró cero diferencias de pinyin en 445 palabras nuevas. La única excepción fue una frase.
- **Lo que no funcionó:**
  - La migración del esquema tuvo que calcular datos (la etapa de ayuda) dentro de la transacción de actualización. Funciona, pero cada migración futura con datos necesitará su prueba con una base del esquema anterior.
- **Para el siguiente sprint:**
  - Sustituir el ADR-0012 por la interfaz con componentes y los tokens de Penpot, autoalojar las fuentes y rehacer el lienzo según el diseño (sprint 3).

## Commits
| Commit | Tipo | Resumen |
|---|---|---|
| `deb9308` / `132301a` | rojo / verde | Repaso y tarjeta en una transacción; recálculo por palabra; esquema v2 |
| `37f1a32` / `0d5fc23` | rojo / verde | Sesiones, identificador del dispositivo y último respaldo en IndexedDB |
| `ecbdb2f` / `e1ae483` | rojo / verde | Ajustes con fecha por campo y fusión por campo |
| `9a12374` | prueba | Migración v1→v2 sin pérdida |
| `b03e016` / `8c83c61` | rojo / verde | Etapa de ayuda derivada (ADR-0018) |
| `2cbb653` / `a9f0b6d` | rojo / verde | HSK 2 y 3, catálogo multinivel y agrupación por lección |
| `13ac759` / `171d172` | rojo / verde | Importar fusiona ajustes y recalcula solo lo importado |
| `cb6bec3` | prueba | Desempate de repasos simultáneos |
