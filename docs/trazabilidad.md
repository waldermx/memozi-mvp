# Matriz de trazabilidad

Relaciona cada requisito y criterio de la especificación («Diseño de la app - bosquejo», 2026-11-27) con el código que lo implementa, las pruebas que lo verifican, el sprint en que se trabajó y su estado. La especificación manda: si el código y el documento no coinciden, se corrige el código; si el documento tiene un error o un hueco, se registra en un ADR y en «Cambios propuestos a la especificación» (`docs/proceso-spec-driven.md`).

**Estados**
- **Cumple:** el criterio tiene una prueba automatizada en verde o una prueba manual documentada.
- **Parcial:** una parte del criterio está implementada y verificada. La columna «Falta» dice qué queda y en qué sprint.
- **Pendiente:** todavía no está implementado.
- **Fuera:** Won't de la Tabla 1, o Could que el diseño no trae.

**Rutas:** `src/…` es código, `tests/…` son pruebas. Las E2E están en `tests/e2e/`.
**Última actualización:** sprint 1, 2026-11-30.

## Resumen

| Grupo | Total | Cumple | Parcial | Pendiente | Fuera |
|---|---|---|---|---|---|
| Requisitos funcionales Must (RF-01 a RF-09) | 9 | 1 | 8 | 0 | 0 |
| Requisitos funcionales Should (RF-10 a RF-15) | 6 | 0 | 5 | 1 | 0 |
| Requisitos funcionales Could (RF-16 a RF-18) | 3 | 0 | 0 | 2 | 1 |
| Requisitos funcionales Won't (RF-19 a RF-22) | 4 | 0 | 0 | 0 | 4 |
| Requisitos no funcionales (RNF-01 a RNF-11) | 11 | 4 | 7 | 0 | 0 |
| Historias Must (HU-01 a HU-07, HU-14, HU-15) | 9 | 1 | 8 | 0 | 0 |
| Historias Should (HU-08 a HU-13, HU-16, HU-17) | 8 | 0 | 6 | 2 | 0 |
| Historias Could (HU-18) | 1 | 0 | 0 | 1 | 0 |
| Criterios del prototipo (Tabla 15) | 5 | 1 | 4 | 0 | 0 |

Ningún Must ni Should queda sin fila.

## Requisitos funcionales (Tabla 1)

| Clave | Prior. | Sprint espec. | Implementación | Pruebas | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|---|---|
| RF-01 Palabras HSK 1 por lección | Must | 2 y 3 | `content/data/hsk1.psv`, `src/adapters/content/package-catalog.ts`, `src/ui/views.ts` (diccionario) | `tests/integration/package-catalog.test.ts`, `content-package.test.ts`, `diccionario.spec.ts` | borrador | Parcial | Las lecciones son bloques de 10 en orden alfabético y no tienen tema (ADR-0011). Faltan la prueba unitaria de la agrupación y la E2E de la lista (Tabla 15, criterio 2). Sprints 2 y 3 |
| RF-02 FSRS y vencidas cada día | Must | 1 y 4 | `src/domain/queue.ts` (`isDue`, `buildQueue`), `src/domain/calendar.ts`, `src/application/study.ts`, `src/adapters/scheduling/ts-fsrs-scheduler.ts` | `tests/unit/domain/queue.test.ts`, `calendar.test.ts`, `tests/unit/application/study.test.ts` (cambio de día), `tests/integration/ts-fsrs-scheduler.test.ts` | S1: `0933d6a`, `c35fb49`, `3b173bd`, `38b5015` | Parcial | Límite de palabras nuevas por día y no por sesión; E2E con datos de días anteriores (Tabla 15, criterio 3). Sprint 4 |
| RF-03 Escritura con retroalimentación | Must | 3 | `src/ui/escritura/hanzi-writer-quiz.ts` | `sesion.spec.ts` (trazo correcto y equivocado) | S1: `27932f1`, `649edd8` | Parcial | Aviso ámbar con ícono, colores de los tokens, cuadrícula, Deshacer y Ver trazos según Penpot. Sprint 3 |
| RF-04 Ayuda que se retira por etapas | Must | 3 | `src/ui/app.ts` (`runWord`, etapas guía, contorno y lienzo) | `sesion.spec.ts` («una palabra nueva recorre guía, contorno y lienzo») | borrador | Parcial | Presentación previa y marcas de etapa de Penpot; prueba de componente. Sprint 3 |
| RF-05 Calificar, registrar, mostrar próximo | Must | 4 | `src/domain/grading.ts`, `src/domain/word-outcome.ts`, `src/application/study.ts` | `grading.test.ts`, `word-outcome.test.ts`, `study.test.ts`, `sesion.spec.ts` | S1: `0933d6a`, `c35fb49` | Parcial | Mostrar la fecha del próximo repaso al terminar cada palabra (HU-04). Sprint 4 |
| RF-06 Progreso en el dispositivo | Must | 2 | `src/adapters/storage/indexeddb-progress.ts` | `tests/integration/indexeddb-progress.test.ts` | borrador | Parcial | Guardado atómico de repaso y tarjeta; esquema completo de la Tabla 9 (sesión, etapa de ayuda, fecha por campo de ajustes). Sprint 2 |
| RF-07 Sin conexión | Must | 2 y 4 | `vite.config.ts` (precaché de la PWA) | `sin-conexion.spec.ts` | borrador | Parcial | Recorrido completo de RNF-01 (estudiar, resumen y avances) sin red; instalación verificada. Sprint 4 |
| RF-08 Resumen de la sesión | Must | 4 | `src/domain/session.ts` (`summarizeSession`), `src/ui/views.ts` | `session.test.ts`, `sesion.spec.ts` | borrador | Parcial | Separar repasadas y nuevas; diseño de Penpot. Sprint 4 |
| RF-09 Interfaz en español | Must | Todos | `src/i18n/es.ts`, `src/i18n/format.ts` | `tests/unit/ui/strings.test.ts` | borrador | Cumple | Mantener en cada sprint (DoD) |
| RF-10 Primer uso guiado | Should | 5 | `src/ui/app.ts` (bienvenida) | `navegacion.spec.ts` | borrador | Parcial | Punto de partida, ritmo, tema, instalación y almacenamiento persistente (Figura 2). Sprint 5 |
| RF-11 Avances | Should | 5 | `src/domain/progress-overview.ts` | `progress-overview.test.ts` | S1: `3b173bd`, `38b5015` | Parcial | Desglose por nivel y racha. Sprint 5 |
| RF-12 Búsqueda y ficha | Should | 3 y 5 | `src/domain/search.ts`, `src/ui/views.ts` | `search.test.ts`, `diccionario.spec.ts` | borrador | Parcial | Fecha del próximo repaso en la ficha y «agregar a mi estudio» (Tabla 7). Sprints 3 y 5 |
| RF-13 Ajustes | Should | 5 | `src/domain/settings.ts`, `src/ui/app.ts` | `settings.test.ts`, `navegacion.spec.ts` | borrador | Parcial | Restablecer, fechas por campo y temas de Penpot. Sprint 5 |
| RF-14 Exportar e importar | Should | 6 | `src/domain/backup.ts`, `src/application/backup-use-cases.ts` | `backup.test.ts`, `backup-use-cases.test.ts`, `navegacion.spec.ts` | borrador | Parcial | Aviso de 14 días en Inicio, compartir, error por falta de espacio y fusión de ajustes por campo (Tabla 7). Sprint 6 |
| RF-15 HSK 2 y 3 | Should | 2 | — | — | — | Pendiente | Mismo proceso de datos. Sprint 2 |
| RF-16 Voz del sistema | Could | 5 | — | — | — | Pendiente | HU-18. Sprint 5 |
| RF-17 Temas Pop, Té y Calma oscuro | Could | 5 | — | — | — | Pendiente | Están en Penpot. Sprints 3 y 5 |
| RF-18 Repaso sin trazo | Could | — | — | — | — | Fuera | El diseño no lo trae y la especificación no le asigna sprint |
| RF-19 Sincronización | Won't | — | Formato de repasos con UUID y fusión idempotente (`src/domain/review.ts`, ADR-0007) | `review.test.ts` | — | Fuera | El formato ya la admite (§4.4) |
| RF-20 Notificaciones | Won't | — | — | — | — | Fuera | — |
| RF-21 Mazos propios | Won't | — | — | — | — | Fuera | — |
| RF-22 iOS nativo | Won't | — | — | — | — | Fuera | La PWA lo cubre |

## Requisitos no funcionales (Tabla 2)

| Clave | Criterio medible | Verificación | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|
| RNF-01 Sin conexión | Recorrido completo en modo avión | `sin-conexion.spec.ts` | borrador | Parcial | El recorrido completo (estudiar, resumen y avances) sin red; prueba manual en el teléfono. Sprints 4 y 6 |
| RNF-02 Respuesta del trazo | ≤ 100 ms en el teléfono de referencia | `latencia.spec.ts`; `docs/mediciones/hu-14-latencia-del-trazo.md` | S1: `34433ed`, `649edd8` | Parcial | Medición en el teléfono físico (sprint 6; al final, con el SDK instalado) |
| RNF-03 Respuesta de la interfaz | ≤ 400 ms; arranque en frío ≤ 3 s | — | — | Parcial | Medición en el teléfono. Sprint 6 |
| RNF-04 Accesibilidad | Contraste AA, 48 px, 200 %, sin solo color, sin límites de tiempo | `accesibilidad.spec.ts` (axe, WCAG 2.2 AA, 4 pantallas) | S1: `2312328`, `5d3b0b3` | Parcial | axe en la sesión y en el primer uso; contraste de los 4 temas; revisión con lector de pantalla. Sprints 3 a 5 |
| RNF-05 Privacidad | Sin peticiones a terceros | `sin-conexion.spec.ts` (registro de red) | borrador | Cumple | Extender el registro a todas las E2E y autoalojar las fuentes (sprint 3) |
| RNF-06 Integridad | Se pierde a lo sumo la palabra en curso; ida y vuelta del respaldo | `indexeddb-progress.test.ts`, `backup-use-cases.test.ts` | borrador | Parcial | Guardado atómico de repaso y tarjeta. Sprint 2 |
| RNF-07 Mantenibilidad | Regla de dependencias en CI; cobertura del núcleo ≥ 90 %; tipos estrictos | `tests/architecture/dependency-rule.test.ts`; `vitest.config.ts` (umbral) | S1: `636ff20`, `27932f1` | Cumple | — |
| RNF-08 Portabilidad | PWA en Chrome y Firefox; APK con Capacitor | E2E en Chromium (escritorio y Pixel 7) y Firefox | borrador | Parcial | APK. Sprint 6 |
| RNF-09 Licencias | Dependencias compatibles con AGPLv3; datos con su licencia | `npm run licencias` en CI; `public/content/hsk1/LICENCIAS*` | borrador | Cumple | Fuentes OFL al autoalojarlas (sprint 3) |
| RNF-10 Localización | Cadenas en archivo de traducción; definiciones por idioma | `tests/unit/ui/strings.test.ts` | borrador | Cumple | Mantener en cada sprint |
| RNF-11 Seguridad del cliente | CSP sin terceros; definiciones como texto | `src/ui/dom.ts` (solo `textContent`) | borrador | Parcial | CSP y prueba de inyección. Sprint 4 |

## Historias de usuario (Tabla 3)

| Clave | Prior. | Criterios de aceptación → verificación | Trabajo (sprint) | Estado | Falta |
|---|---|---|---|---|---|
| HU-01 | Must | 150 palabras agrupadas por lección → `content-package.test.ts`; forma, pinyin y español → `package-catalog.test.ts`; sin conexión → `sin-conexion.spec.ts` | borrador | Parcial | Lecciones con sentido pedagógico y pantalla de lecciones. Sprints 2 y 3 |
| HU-02 | Must | Tres etapas → `sesion.spec.ts`; trazo correcto se fija y el equivocado muestra aviso ámbar → `sesion.spec.ts`; pista a los tres errores → `hanzi-writer-quiz.ts` (`HINT_AFTER_MISTAKES`); animación del orden → botón «Ver orden» | S1: `27932f1` | Parcial | Ícono en el aviso; prueba de la pista; diseño de Penpot. Sprint 3 |
| HU-03 | Must | Vencidas de la más atrasada a la más reciente, nuevas hasta el límite → `queue.test.ts`; indica el siguiente vencimiento → `queue.test.ts` (`nextDueMs`) | S1: `0933d6a`, `c35fb49` | Parcial | Límite por día; pantalla «Todo al día» con la fecha. Sprint 4 |
| HU-04 | Must | Pinyin y significado sin carácter → `sesion.spec.ts`; varios caracteres uno por uno → `word-outcome.test.ts`; «otra vez» vuelve a la cola → `session.test.ts`; fecha del próximo → pendiente | S1: `0933d6a`, `c35fb49` | Parcial | Fecha del próximo al terminar cada palabra; la palabra como referencia. Sprint 4 |
| HU-05 | Must | Cada repaso se guarda al terminar la palabra → `study.test.ts`; reabrir sin conexión → `sin-conexion.spec.ts`; cierre forzado pierde a lo sumo la palabra en curso → pendiente | borrador | Parcial | Transacción única para el repaso y la tarjeta. Sprint 2 |
| HU-06 | Must | Recorrido en modo avión → `sin-conexion.spec.ts`; PWA instalable → manifiesto y service worker | borrador | Parcial | Verificar la instalación en Android y en computadora. Sprint 4 |
| HU-07 | Must | Repasadas y nuevas, aciertos a la primera y próximo repaso → `session.test.ts`; sin culpa; una sola acción → `sesion.spec.ts` | borrador | Parcial | Separar repasadas y nuevas. Sprint 4 |
| HU-08 | Should | ≤ 3 pantallas antes de la práctica, se pueden omitir, sin datos personales → `navegacion.spec.ts` | borrador | Parcial | Flujo completo de la Figura 2. Sprint 5 |
| HU-09 | Should | Aprendidas, por repasar y nuevas por nivel; 30 días → `progress-overview.test.ts` | S1: `3b173bd`, `38b5015` | Parcial | Por nivel. Sprint 5 |
| HU-10 | Should | Búsqueda por carácter, pinyin sin tonos o español → `search.test.ts`, `diccionario.spec.ts`; ficha con animación, próximo repaso y práctica → parcial | borrador | Parcial | Próximo repaso en la ficha. Sprints 3 y 5 |
| HU-11 | Should | Tres ritmos; ≤ 3 opciones por ajuste; aplica a la siguiente sesión; persiste → `settings.test.ts`, `navegacion.spec.ts` | borrador | Parcial | Restablecer; tema según Penpot. Sprint 5 |
| HU-12 | Should | Versión del formato, fusión sin duplicar, idempotente, archivo dañado → `backup.test.ts`, `backup-use-cases.test.ts`, `navegacion.spec.ts` | borrador | Parcial | Casos de la Tabla 7. Sprint 6 |
| HU-13 | Should | APK firmado con Capacitor y prueba de humo en el teléfono | — | Pendiente | Sprint 6, con el SDK de Android instalado al final |
| HU-14 | Must | Medición documentada del fin del trazo al resultado → `latencia.spec.ts`, `docs/mediciones/hu-14-latencia-del-trazo.md`; decisión en ADR-02 → `docs/adr/0002-…` | S1: `34433ed`, `649edd8`, `a4a0771` | Cumple | Confirmar en el teléfono (condición del ADR-0002) |
| HU-15 | Must | Cada carácter de HSK 1 con trazos y CI falla si falta alguno → `content-build.test.ts`, `content-package.test.ts`; paquete con licencias; reproducible → CI (`git diff --exit-code`) | S1: `717b451` | Parcial | HSK 2 y 3 (RF-15). Sprint 2 |
| HU-16 | Should | README, guía de contribución y ADR → existen; pruebas en < 2 min en cada solicitud de cambios → `npm run ci` (unitarias en segundos), E2E en 1,7 min en un i5 y 9 min en el Celeron (sprint 1) | borrador | Parcial | Ejecutar el flujo en GitHub (requiere remoto) y documentar los tiempos. Sprint 6 |
| HU-17 | Should | Sitio sin terceros, enlaces y política de privacidad | — | Pendiente | Sprint 7 |
| HU-18 | Could | Botón de audio solo si hay voz en chino | — | Pendiente | Sprint 5 |
| ÉP-01 | Won't | El formato de los datos admite la sincronización → `review.test.ts` (`mergeReviews`) | — | Fuera | — |

## Criterios del prototipo (Tabla 15)

| Criterio | Historias | Prueba exigida | Estado | Falta |
|---|---|---|---|---|
| 1. Se instala y se ejecuta en Android | HU-06, HU-13 | Prueba de humo con la PWA instalada (sprint 4) y con el APK (sprint 6) | Parcial | Teléfono físico; APK |
| 2. Palabras organizadas en lecciones | HU-01 | Prueba unitaria de la agrupación y E2E de la lista | Parcial | Las dos pruebas. Sprint 2 |
| 3. Repaso conforme al algoritmo | HU-03, HU-04 | Pruebas unitarias de la cola con reloj sustituto (`queue.test.ts`, `study.test.ts`) y E2E con datos de días anteriores (`sesion.spec.ts` siembra un repaso vencido) | Parcial | E2E con varios días de historial. Sprint 4 |
| 4. Dibujar con el dedo y retroalimentación | HU-02, HU-04 | E2E con trazos correctos y equivocados (`sesion.spec.ts`); prueba manual en el teléfono | Parcial | Prueba manual en el teléfono |
| 5. Interfaz completamente en español | RNF-10 | `strings.test.ts` y revisión manual | Cumple | — |
