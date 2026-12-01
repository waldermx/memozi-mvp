# Matriz de trazabilidad

Relaciona cada requisito y criterio de la especificación («Diseño de la app - bosquejo», 2026-11-27) con el código que lo implementa, las pruebas que lo verifican, el sprint en que se trabajó y su estado. La especificación manda: si el código y el documento no coinciden, se corrige el código; si el documento tiene un error o un hueco, se registra en un ADR y en «Cambios propuestos a la especificación» (`docs/proceso-spec-driven.md`).

**Estados**
- **Cumple:** el criterio tiene una prueba automatizada en verde o una prueba manual documentada.
- **Parcial:** una parte del criterio está implementada y verificada. La columna «Falta» dice qué queda y en qué sprint.
- **Pendiente:** todavía no está implementado.
- **Fuera:** Won't de la Tabla 1, o Could que el diseño no trae.

**Rutas:** `src/…` es código, `tests/…` son pruebas. Las E2E están en `tests/e2e/`.
**Última actualización:** sprint 5, 2026-11-30.

## Resumen

| Grupo | Total | Cumple | Parcial | Pendiente | Fuera |
|---|---|---|---|---|---|
| Requisitos funcionales Must (RF-01 a RF-09) | 9 | 9 | 0 | 0 | 0 |
| Requisitos funcionales Should (RF-10 a RF-15) | 6 | 5 | 1 | 0 | 0 |
| Requisitos funcionales Could (RF-16 a RF-18) | 3 | 2 | 0 | 0 | 1 |
| Requisitos funcionales Won't (RF-19 a RF-22) | 4 | 0 | 0 | 0 | 4 |
| Requisitos no funcionales (RNF-01 a RNF-11) | 11 | 6 | 5 | 0 | 0 |
| Historias Must (HU-01 a HU-07, HU-14, HU-15) | 9 | 8 | 1 | 0 | 0 |
| Historias Should (HU-08 a HU-13, HU-16, HU-17) | 8 | 4 | 2 | 2 | 0 |
| Historias Could (HU-18) | 1 | 1 | 0 | 0 | 0 |
| Criterios del prototipo (Tabla 15) | 5 | 3 | 2 | 0 | 0 |

Ningún Must ni Should queda sin fila.

## Requisitos funcionales (Tabla 1)

| Clave | Prior. | Sprint espec. | Implementación | Pruebas | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|---|---|
| RF-01 Palabras HSK 1 por lección | Must | 2 y 3 | `content/data/hsk1.psv`, `src/domain/lessons.ts` (`groupByLesson`), `src/adapters/content/package-catalog.ts`, `src/ui/views.ts` (diccionario) | `tests/unit/domain/lessons.test.ts`, `tests/integration/package-catalog.test.ts`, `content-package.test.ts`, `diccionario.spec.ts` («lista las palabras… agrupadas por lección») | S2: `2cbb653`, `a9f0b6d` | Cumple | Pantalla de lecciones con el diseño de Penpot (sprint 3). Las lecciones siguen siendo bloques de 10 en el orden de la lista (ADR-0011); su criterio pedagógico es decisión del autor (propuesta n.º 7) |
| RF-02 FSRS y vencidas cada día | Must | 1 y 4 | `src/domain/queue.ts` (`isDue`, `buildQueue`, `newWordsStartedOn`; cupo diario, ADR-0026), `src/domain/calendar.ts`, `src/application/study.ts`, `src/adapters/scheduling/ts-fsrs-scheduler.ts` | `tests/unit/domain/queue.test.ts`, `calendar.test.ts`, `tests/unit/application/study.test.ts` (cambio de día y cupo diario), `tests/integration/ts-fsrs-scheduler.test.ts`, `repaso-dias.spec.ts` (tres días con reloj sustituto) | S1: `0933d6a`, `c35fb49`, `3b173bd`, `38b5015`; S4: `7bf53c6` | Cumple | — |
| RF-03 Escritura con retroalimentación | Must | 3 | `src/ui/escritura/hanzi-writer-quiz.ts`, `src/domain/character-attempt.ts`, `src/domain/canvas-tools.ts` (ADR-0025), `src/ui/mensajes.ts` (ADR-0022) | `character-attempt.test.ts`, `canvas-tools.test.ts`, `mensajes.test.ts`, `sesion.spec.ts` (trazo correcto, aviso ámbar con ícono, lienzo inmóvil, pista y diccionario), `pantallas.spec.ts` | S1: `27932f1`, `649edd8`; S3: `fc8b914`, `dffebac`, `f012af7`; S4: `af8e084`, `4e9ebb6` | Cumple | — |
| RF-04 Ayuda que se retira por etapas | Must | 3 | `src/domain/help-stage.ts` (ADR-0018), `src/ui/sesion.ts` (presentación e indicador de pasos, ADR-0021), `src/ui/app.ts` (`runSession`, `runWord`) | `help-stage.test.ts`, `replay.test.ts`, `queue.test.ts`, `sesion.test.ts` (rótulo de etapa), `sesion.spec.ts` («una palabra nueva pasa por la presentación, guía, contorno y lienzo en blanco») | S2: `b03e016`, `8c83c61`; S3: `dffebac`, `a013f40` | Cumple | — |
| RF-05 Calificar, registrar, mostrar próximo | Must | 4 | `src/domain/grading.ts` (tres niveles y motivo, ADR-0023), `src/domain/word-outcome.ts`, `src/application/study.ts`, `src/ui/sesion.ts` (cierre de la palabra) | `grading.test.ts`, `word-outcome.test.ts`, `study.test.ts`, `sesion.spec.ts` (calificación y «Próximo repaso» con «Continuar») | S1: `0933d6a`, `c35fb49`; S4: `16adeb0`, `4e9ebb6` | Cumple | — |
| RF-06 Progreso en el dispositivo | Must | 2 | `src/adapters/storage/indexeddb-progress.ts` (esquema v2: repasos por palabra, tarjetas con etapa de ayuda, sesiones, ajustes con fecha por campo y meta) | `tests/integration/indexeddb-progress.test.ts` (transacción única, migración v1→v2), `study.test.ts`, `session-use-cases.test.ts` | S2: `deb9308`, `132301a`, `37f1a32`, `0d5fc23`, `9a12374` | Cumple | — |
| RF-07 Sin conexión | Must | 2 y 4 | `vite.config.ts` (precaché de la PWA) | `sin-conexion.spec.ts` (sesión, resumen, avances y reapertura sin red; criterios de instalación) | borrador; S4: `456a6cc` | Cumple | Prueba manual en el teléfono (sprint 6) |
| RF-08 Resumen de la sesión | Must | 4 | `src/domain/session.ts` (`summarizeSession`), `src/ui/views.ts` (`summaryView`, Penpot «Resumen de sesión») | `session.test.ts`, `sesion.spec.ts` | borrador; S4: `7bf53c6` | Cumple | — |
| RF-09 Interfaz en español | Must | Todos | `src/i18n/es.ts`, `src/i18n/format.ts` | `tests/unit/ui/strings.test.ts` | borrador | Cumple | Mantener en cada sprint (DoD) |
| RF-10 Primer uso guiado | Should | 5 | `src/ui/app.ts` (`showBienvenida`, `empezarDesdeBienvenida`, `showInstalacion`), `src/ui/views.ts` (`bienvenidaView`, `instalacionView`), `src/ui/instalacion.ts`, `src/domain/lessons.ts` (`newWordOrder`, ADR-0028) | `primer-uso.spec.ts` (tres pantallas, «Saltar», «Atrás», práctica con 一, instalación, persistencia, importar), `instalacion.test.ts`, `lessons.test.ts` | borrador; S5: `730073a`, `0da0e8e` | Cumple | Figura 2 con el nivel como mazo y el tema (propuesta n.º 9, resuelta) |
| RF-11 Avances | Should | 5 | `src/domain/progress-overview.ts`, `src/domain/progress-stats.ts` (ADR-0031), `src/ui/views.ts` (`avancesView`, `avancesVacioView`, racha y últimos en `homeView`) | `progress-overview.test.ts`, `progress-stats.test.ts`, `avances.spec.ts`, `accesibilidad.spec.ts` | S1: `3b173bd`, `38b5015`; S5: `1a70990`, `e17d30b`, `ab82eec` | Cumple | Definir la racha y agregar la previsión y los aciertos a HU-09 (propuesta n.º 18) |
| RF-12 Búsqueda y ficha | Should | 3 y 5 | `src/domain/search.ts` (ü, inicio de palabra, `searchRank`; ADR-0032), `src/domain/lessons.ts` (`prioritize`), `src/application/study.ts` (`addToStudy`), `src/ui/views.ts`, `src/ui/diccionario.ts` | `search.test.ts`, `lessons.test.ts`, `study.test.ts`, `diccionario.spec.ts` | borrador; S3; S5: `6ff9f0d` | Cumple | Precisar HU-10 y la Tabla 7 (propuesta n.º 19) |
| RF-13 Ajustes | Should | 5 | `src/domain/settings.ts` (tema y modo, nivel de las nuevas, nivel de ayuda, audio, reducir movimiento, `resetSettings`; ADR-0028), `src/ui/views.ts` (`ajustesView`, `cuentaView`, `acercaView`), `src/ui/componentes` (`grupoOpciones`, `interruptor`, `fila`), `scripts/design/tokens.ts` | `settings.test.ts`, `design-tokens.test.ts`, `ajustes.spec.ts`, `navegacion.spec.ts`, `accesibilidad.spec.ts` | borrador; S3: `a57a876`; S5: `730073a`, `38743c9` | Cumple | Sin mano dominante y con los ajustes de Penpot (propuesta n.º 16) |
| RF-14 Exportar e importar | Should | 6 | `src/domain/backup.ts` (`backupReminderDue`), `src/application/backup-use-cases.ts`, `src/ui/respaldo.ts` (descarga en la PWA; Filesystem y Share en el APK) | `backup.test.ts`, `backup-use-cases.test.ts`, `respaldo.test.ts`, `navegacion.spec.ts`, `respaldo.spec.ts` | borrador; S6: `70ba181`, `a561763` | Cumple | Probado a mano en el APK: se abre el menú de compartir y cancelar no anota la fecha. Falta que el autor guarde un archivo de verdad (Archivos o Drive) y lo vuelva a importar. El respaldo no lleva la etapa alcanzada de las palabras nuevas (ADR-0034) |
| RF-15 HSK 2 y 3 | Should | 2 | `content/data/hsk2.psv`, `hsk3.psv`, `content/scripts/build-content.ts`, `content/scripts/lib/build-package.ts`, `catalogFromPackages` (ADR-0019) | `content-build.test.ts` (nivel, lista de referencia, frases), `content-package.test.ts` (tres niveles), `package-catalog.test.ts`, `diccionario.spec.ts` | S2: `2cbb653`, `a9f0b6d` | Cumple | Las glosas en español de HSK 2 y 3 son un borrador pendiente de revisión del autor (lo dice su fuente) |
| RF-16 Voz del sistema | Could | 5 | `src/domain/speech.ts` (`pickChineseVoice`), `src/ui/voz.ts`, `src/domain/canvas-tools.ts` (Audio), `src/ui/diccionario.ts` (altavoz de la ficha) | `speech.test.ts`, `canvas-tools.test.ts`, `voz.spec.ts` (doble de `speechSynthesis`) | S5: `647ae79` | Cumple | Oírla en el teléfono (sprint 6). Solo voces locales (propuesta n.º 22) |
| RF-17 Temas Pop, Té y Calma oscuro | Could | 5 | `design/penpot/tokens.json` (seis temas; Pop y Té oscuros creados en Penpot, ADR-0028), `design/penpot/exportar.js`, `scripts/design/tokens.ts`, `src/ui/tema/tokens.css`, `src/domain/settings.ts` (`themeAttribute`) | `design-tokens.test.ts` (seis temas, contraste AA), `accesibilidad.spec.ts` (axe en los seis temas), `ajustes.spec.ts` (tema y modo, «Sistema») | S3: `44850fb`, `4f91e00`; S5: `e845d24`, `38743c9` | Cumple | El autor revisa Pop y Té oscuros en Penpot (propuesta n.º 17) |
| RF-18 Repaso sin trazo | Could | — | — | — | — | Fuera | El diseño no lo trae y la especificación no le asigna sprint |
| RF-19 Sincronización | Won't | — | Formato de repasos con UUID y fusión idempotente (`src/domain/review.ts`, ADR-0007) | `review.test.ts` | — | Fuera | El formato ya la admite (§4.4) |
| RF-20 Notificaciones | Won't | — | — | — | — | Fuera | — |
| RF-21 Mazos propios | Won't | — | — | — | — | Fuera | — |
| RF-22 iOS nativo | Won't | — | — | — | — | Fuera | La PWA lo cubre |

## Requisitos no funcionales (Tabla 2)

| Clave | Criterio medible | Verificación | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|
| RNF-01 Sin conexión | Recorrido completo en modo avión | `sin-conexion.spec.ts` (estudiar, resumen, avances y reapertura) | borrador; S4: `456a6cc` | Parcial | Prueba manual en el teléfono. Sprint 6 |
| RNF-02 Respuesta del trazo | ≤ 100 ms en el teléfono de referencia | `latencia.spec.ts`; `scripts/medir/telefono.ts`; `docs/mediciones/hu-14-latencia-del-trazo.md`, `docs/mediciones/rnf-02-03-telefono.md` | S1: `34433ed`, `649edd8`; S6 | Cumple, con desviación | En el POCO X7 Pro (gama media alta, no de gama baja; decisión del autor): fotograma p95 25 ms, 63 ms con la CPU frenada ×6. Falta un teléfono de gama baja real |
| RNF-03 Respuesta de la interfaz | ≤ 400 ms; arranque en frío ≤ 3 s | `scripts/medir/telefono.ts`; `docs/mediciones/rnf-02-03-telefono.md` | S6 | Cumple, con desviación | Cambio de pantalla más lento 178 ms (×6) y arranque en frío de 0,5 a 0,9 s, en el mismo teléfono |
| RNF-04 Accesibilidad | Contraste AA, 48 px, 200 %, sin solo color, sin límites de tiempo | `accesibilidad.spec.ts` (axe, WCAG 2.2 AA en todas las pantallas, también primer uso, Avances, Cuenta, Ajustes y Acerca de, en los seis temas), `pantallas.spec.ts` (nueve tamaños, controles y tarjetas de opción de 48 px) | S1: `2312328`, `5d3b0b3`; S3; S4: `d16d6fa`, `ae71357`; S5: `38743c9` | Parcial | Revisión manual con TalkBack. Sprint 6 |
| RNF-05 Privacidad | Sin peticiones a terceros | `sin-conexion.spec.ts` (registro de red) | borrador | Cumple | Extender el registro a todas las E2E y autoalojar las fuentes (sprint 3) |
| RNF-06 Integridad | Se pierde a lo sumo la palabra en curso; ida y vuelta del respaldo | `indexeddb-progress.test.ts` («si la tarjeta no se puede guardar, tampoco queda el repaso»), `study.test.ts` (una sola escritura), `backup-use-cases.test.ts` | S2: `deb9308`, `132301a`, `13ac759`, `171d172` | Cumple | — |
| RNF-07 Mantenibilidad | Regla de dependencias en CI; cobertura del núcleo ≥ 90 %; tipos estrictos | `tests/architecture/dependency-rule.test.ts`; `vitest.config.ts` (umbral) | S1: `636ff20`, `27932f1` | Cumple | — |
| RNF-08 Portabilidad | PWA instalable en Chrome (Android y computadora) y en Firefox para Android; APK con Capacitor | E2E en Chromium (escritorio y Pixel 7) y Firefox de escritorio como sitio; `docs/mediciones/hu-06-instalacion.md` | borrador; S5: `373480c` | Parcial | APK y Firefox para Android en el teléfono. Sprint 6. Texto de RNF-08 (propuesta n.º 21) |
| RNF-09 Licencias | Dependencias compatibles con AGPLv3; datos con su licencia | `npm run licencias` en CI; `public/content/hskN/licencias/` | borrador | Cumple | Fuentes OFL al autoalojarlas (sprint 3) |
| RNF-10 Localización | Cadenas en archivo de traducción; definiciones por idioma | `tests/unit/ui/strings.test.ts` | borrador | Cumple | Mantener en cada sprint |
| RNF-11 Seguridad del cliente | CSP sin terceros; definiciones como texto | `src/ui/dom.ts` (solo `textContent`), `index.html` (CSP, ADR-0027); `csp.test.ts`, `inyeccion.test.ts`, `sin-conexion.spec.ts` (cero violaciones) | borrador; S4: `456a6cc` | Cumple | `frame-ancestors` como cabecera de Netlify (sprint 7) |

## Historias de usuario (Tabla 3)

| Clave | Prior. | Criterios de aceptación → verificación | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|
| HU-01 | Must | 150 palabras agrupadas por lección → `lessons.test.ts`, `content-package.test.ts`, `diccionario.spec.ts`; forma, pinyin y español → `package-catalog.test.ts`, `diccionario.spec.ts`; estado y filtros por nivel y estado → `word-status.test.ts`, `diccionario.spec.ts`; encabezado fijo → `diccionario.spec.ts`; sin conexión → `sin-conexion.spec.ts` | S2: `2cbb653`, `a9f0b6d`; S3: `97fc6ef`, `dffebac`; S4: `ae71357` | Cumple | — |
| HU-02 | Must | Tres etapas → `sesion.spec.ts`; el trazo correcto se fija y el equivocado muestra un aviso ámbar con ícono → `mensajes.test.ts`, `sesion.spec.ts`; pista a los tres errores → `character-attempt.test.ts`, `sesion.spec.ts`; animación del orden en la guía y el contorno, y pista pedida → `canvas-tools.test.ts`, `sesion.spec.ts` (ADR-0025); en el lienzo en blanco, la consigna sin el carácter → `sesion.test.ts`, `sesion.spec.ts`; «Ver trazos» despinta todos y dibuja uno por uno → `cadena.test.ts`, `diccionario.spec.ts` (S5) | S1: `27932f1`; S3: `fc8b914`, `dffebac`, `f012af7`; S4: `af8e084` | Cumple | Cambios de HU-02 propuestos (n.º 12 y 24) |
| HU-03 | Must | Vencidas de la más atrasada a la más reciente, nuevas hasta el cupo diario del ritmo → `queue.test.ts`, `study.test.ts`, `repaso-dias.spec.ts`; sin nada pendiente, la fecha del siguiente → `repaso-dias.spec.ts` («Todo al día») | S1: `0933d6a`, `c35fb49`; S4: `7bf53c6` | Cumple | Precisar «por día» en HU-03 (propuesta n.º 15) |
| HU-04 | Must | Pinyin y significado sin carácter → `sesion.spec.ts`; varios caracteres uno por uno → `word-outcome.test.ts`; calificación en tres niveles y «otra vez» vuelve a la cola → `grading.test.ts`, `session.test.ts`, `sesion.spec.ts` (ADR-0023); fecha del próximo → `sesion.spec.ts` | S1: `0933d6a`, `c35fb49`; S4: `16adeb0`, `012ada8`, `4e9ebb6` | Cumple | Cambio de la regla propuesto a la especificación (n.º 13) |
| HU-05 | Must | Cada repaso se guarda al terminar la palabra → `study.test.ts`; reabrir sin conexión → `sin-conexion.spec.ts`; cierre forzado pierde a lo sumo la palabra en curso → `indexeddb-progress.test.ts` (transacción única que se aborta), `study.test.ts` («una sola escritura atómica») | S2: `deb9308`, `132301a` | Cumple | — |
| HU-06 | Must | Recorrido en modo avión → `sin-conexion.spec.ts` (sesión, resumen, avances y reapertura); PWA instalable → `sin-conexion.spec.ts` (criterios de instalación de Chromium, escritorio y Pixel 7), `primer-uso.spec.ts` (aviso propio al final del primer uso), `docs/mediciones/hu-06-instalacion.md`; una versión nueva no corta la sesión → `actualizacion.spec.ts` (ADR-0030) | borrador; S4: `456a6cc` | Parcial | Prueba de humo con la PWA instalada en un teléfono físico (Tabla 15, criterio 1) |
| HU-07 | Must | Repasadas y nuevas por separado, aciertos a la primera y próximo repaso → `session.test.ts`, `sesion.spec.ts`; sin culpa; una sola acción → `sesion.spec.ts` | borrador; S4: `7bf53c6` | Cumple | — |
| HU-08 | Should | ≤ 3 pantallas antes de la práctica → `primer-uso.spec.ts`; se pueden omitir → `primer-uso.spec.ts` («Saltar» y «Atrás»); sin datos personales → `primer-uso.spec.ts`, `ajustes.spec.ts` | borrador; S5: `0da0e8e` | Cumple | — |
| HU-09 | Should | Aprendidas, por repasar y nuevas por nivel → `progress-stats.test.ts` (`levelBreakdown`), `avances.spec.ts`; 30 días → `progress-overview.test.ts`, `avances.spec.ts`; racha → `progress-stats.test.ts`, `avances.spec.ts` | S1: `3b173bd`, `38b5015`; S5: `1a70990`, `e17d30b` | Cumple | Propuesta n.º 18 |
| HU-10 | Should | Búsqueda por carácter, pinyin sin tonos (ü como v) o español → `search.test.ts`, `diccionario.spec.ts`; ficha con animación carácter por carácter, orden de trazos, próximo repaso, palabras con el carácter, práctica y «agregar a mi estudio» → `word-status.test.ts`, `cadena.test.ts`, `diccionario.spec.ts` | borrador; S3: `97fc6ef`, `dffebac`; S4: `ae71357`; S5: `6ff9f0d` | Cumple | Radical y origen sin fuente de datos (sprint 3, desviación 2) |
| HU-11 | Should | Tres ritmos (5, 10 y 15); ≤ 3 opciones por ajuste; aplica a la siguiente sesión; persiste; restablecer → `settings.test.ts`, `study.test.ts`, `ajustes.spec.ts` | borrador; S5: `730073a`, `38743c9` | Cumple | Sin mano dominante (propuesta n.º 16) |
| HU-12 | Should | Versión del formato, fusión sin duplicar, idempotente, archivo dañado → `backup.test.ts`, `backup-use-cases.test.ts`, `navegacion.spec.ts`; Tabla 7: aviso tras 14 días sin respaldar (también en Inicio), guardar o compartir, falta de espacio → `backup.test.ts`, `respaldo.test.ts`, `respaldo.spec.ts` | borrador; S6: `70ba181`, `a561763` | Cumple | — |
| HU-13 | Should | APK firmado con Capacitor y prueba de humo en el teléfono | — | Pendiente | Sprint 6, con el SDK de Android instalado al final |
| HU-14 | Must | Medición documentada del fin del trazo al resultado → `latencia.spec.ts`, `docs/mediciones/hu-14-latencia-del-trazo.md`; decisión en ADR-02 → `docs/adr/0002-…` | S1: `34433ed`, `649edd8`, `a4a0771` | Cumple | Confirmar en el teléfono (condición del ADR-0002) |
| HU-15 | Must | Cada carácter de HSK 1 (y de HSK 2 y 3) con trazos y la generación falla si falta alguno → `content-build.test.ts`, `content-package.test.ts`; paquete con licencias (también la de complete-hsk-vocabulary); reproducible → CI (`git diff --exit-code`) | S1: `717b451`; S2: `2cbb653`, `a9f0b6d` | Cumple | — |
| HU-16 | Should | README, guía de contribución y ADR → existen; pruebas en < 2 min en cada solicitud de cambios → `npm run ci` (unitarias en segundos), E2E en 1,7 min en un i5 y 9 min en el Celeron (sprint 1) | borrador | Parcial | Ejecutar el flujo en GitHub (requiere remoto) y documentar los tiempos. Sprint 6 |
| HU-17 | Should | Sitio sin terceros, enlaces y política de privacidad | — | Pendiente | Sprint 7 |
| HU-18 | Could | Botón de audio en la ficha y el repaso solo con una voz local en chino → `speech.test.ts`, `canvas-tools.test.ts`, `voz.spec.ts` | S5: `647ae79` | Cumple | Oírla en el teléfono (sprint 6) |
| ÉP-01 | Won't | El formato de los datos admite la sincronización → `review.test.ts` (`mergeReviews`) | — | Fuera | — |

## Criterios del prototipo (Tabla 15)

| Criterio | Historias | Prueba exigida | Estado | Falta |
|---|---|---|---|---|
| 1. Se instala y se ejecuta en Android | HU-06, HU-13 | Prueba de humo con la PWA instalada (sprint 4) y con el APK (sprint 6) | Parcial | Teléfono físico; APK |
| 2. Palabras organizadas en lecciones | HU-01 | Prueba unitaria de la agrupación y E2E de la lista | Cumple (`lessons.test.ts`, `diccionario.spec.ts`) | — |
| 3. Repaso conforme al algoritmo | HU-03, HU-04 | Pruebas unitarias de la cola con reloj sustituto (`queue.test.ts`, `study.test.ts`) y E2E con datos de días anteriores (`repaso-dias.spec.ts`, tres días con el reloj de Playwright) | Cumple | — |
| 4. Dibujar con el dedo y retroalimentación | HU-02, HU-04 | E2E con trazos correctos y equivocados (`sesion.spec.ts`); prueba manual en el teléfono | Parcial | Prueba manual en el teléfono |
| 5. Interfaz completamente en español | RNF-10 | `strings.test.ts` y revisión manual | Cumple | — |
