# Sprint 4. Una sesión de repaso completa

- **Rama:** `sprint-4-sesion` (desde `main` en `sprint-3`)
- **Fecha:** 2026-11-30
- **Objetivo (Tabla 5):** HU-03, HU-04, HU-07 y la verificación de HU-06, más los 11 pedidos del autor de la revisión del sprint 3 (`docs/pendientes.md`).
- **Incremento esperado (Tabla 5):** una sesión de repaso completa: cola del día, escritura calificada desde los trazos, fecha del próximo repaso y resumen, todo sin conexión.

## Punto de partida
El autor revisó el incremento del sprint 3 y dejó 11 pedidos. Además aceptó el ADR-0023, que cambia la regla de calificación de la Tabla 6. La auditoría de las historias del sprint encontró estos huecos:

| # | Fuente | Hueco |
|---|---|---|
| 1 | Tabla 6, ADR-0023 | Solo había dos calificaciones; un error suelto daba «otra vez» |
| 2 | HU-03, RF-02 | El límite de palabras nuevas era por sesión: otra sesión el mismo día traía otras diez. Sin nada pendiente, Inicio no decía cuándo vencía el siguiente repaso |
| 3 | HU-04, RF-05 | No se mostraba la fecha del próximo repaso al terminar la palabra |
| 4 | HU-07, RF-08 | El resumen contaba las palabras nuevas también como repasadas; no tenía el diseño de Penpot |
| 5 | HU-06, RF-07, RNF-01 | La E2E sin conexión solo abría el diccionario; no había recorrido de estudio ni prueba de instalación |
| 6 | RNF-11 | No había política de seguridad de contenido ni prueba de inyección |
| 7 | Tabla 15, criterio 3 | No había E2E con historial de varios días |
| 8 | `docs/pendientes.md` | Los 11 pedidos del autor |

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| HU-03 | Vencidas de la más atrasada a la más reciente, y nuevas hasta el límite del ritmo | `queue.test.ts`, `study.test.ts` (cupo diario), `repaso-dias.spec.ts` (tres días con reloj sustituto) | Cumple |
| HU-03 | Sin nada pendiente, se indica cuándo vence el siguiente repaso | `repaso-dias.spec.ts` («Todo al día» con «El siguiente es hoy a las…») | Cumple |
| HU-04 | Pinyin y significado, sin el carácter | `sesion.spec.ts` | Cumple |
| HU-04 | Varios caracteres uno por uno; se califica al terminar el último | `word-outcome.test.ts`, `sesion.spec.ts` | Cumple |
| HU-04 y ADR-0023 | Calificación en tres niveles y «otra vez» vuelve a la cola | `grading.test.ts`, `session.test.ts`, `sesion.spec.ts` (pista → «difícil», diccionario → «otra vez») | Cumple. La regla cambia la especificación (propuesta n.º 13) |
| HU-04, RF-05 | Se muestra la fecha del próximo repaso | `sesion.spec.ts` («Próximo repaso: hoy a las…» con «Continuar») | Cumple |
| HU-07, RF-08 | Repasadas y nuevas por separado, aciertos a la primera, próximo repaso, sin culpa y una sola acción | `session.test.ts`, `sesion.spec.ts` (cifras y un solo botón) | Cumple |
| HU-06, RF-07, RNF-01 | Recorrido completo en modo avión | `sin-conexion.spec.ts` (sesión, resumen, avances y reapertura sin red, en los tres perfiles) | Cumple |
| HU-06 | La PWA puede instalarse en Android y en computadora | `sin-conexion.spec.ts` (criterios de instalación de Chromium por CDP, en escritorio y en Pixel 7) | Parcial: falta la prueba de humo en un teléfono físico (Tabla 15, criterio 1) |
| RNF-11 | CSP sin terceros; definiciones como texto | `csp.test.ts`, `inyeccion.test.ts`, `sin-conexion.spec.ts` (cero violaciones en una sesión) | Cumple |
| Tabla 15, criterio 3 | E2E con datos de días anteriores | `repaso-dias.spec.ts` | Cumple |

### Pedidos del autor

| # | Pedido | Verificación | Decisión |
|---|---|---|---|
| 1 | Animación carácter por carácter | `cadena.test.ts`, `diccionario.spec.ts` | `encadenar` en la presentación y en las dos fichas |
| 2 | La interfaz se adapta a cualquier tamaño | `pantallas.spec.ts`: 13 pantallas en los nueve tamaños, sin desborde y con controles de 48 px | Encontró dos fallas reales: el buscador medía 46 px y la presentación de 爸爸 desbordaba 12 px a 320 de ancho |
| 3 | En el diccionario solo se desplaza la lista | `diccionario.spec.ts` | La lista es el único contenedor con desplazamiento |
| 4 a 8 | Sin Pinyin ni Deshacer; Ver trazos solo con ayuda a la vista; Pista; Diccionario con confirmación | `canvas-tools.test.ts`, `character-attempt.test.ts`, `sesion.spec.ts` | ADR-0025, que sustituye las reglas 3 a 5 del ADR-0021 |
| 9 | Mensaje al terminar el carácter, con la calificación | `grading.test.ts` (`gradeReason`), `sesion.spec.ts` | Entre caracteres avanza solo a los 1,5 s; al terminar la palabra espera «Continuar» (decisión del autor) |
| 10 | Etiqueta «Aprendizaje» o «Repaso» | `sesion.test.ts`, `sesion.spec.ts`, `accesibilidad.spec.ts` | Texto en la barra superior; el borde la distingue también sin color |
| 11 | Pasar a otro carácter tras cada etapa | `session.test.ts`, `repaso-dias.spec.ts` | ADR-0024: cada etapa es un turno y la palabra vuelve tres turnos más atrás (decisión del autor) |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde (tipos estrictos, lint, pruebas, cobertura y licencias). Merge local con `--no-ff` (propuesta n.º 4) |
| Pruebas | 312 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: líneas 98,51 %, sentencias 98,65 %, funciones 100 % y ramas 93,84 % |
| Sin conexión | `sin-conexion.spec.ts` recorre la sesión, el resumen, los avances y la reapertura en modo avión |
| Accesibilidad | axe sin violaciones en el repaso, los dos diálogos, el cierre de la palabra, el resumen y «Todo al día», en los cuatro temas. Controles de 48 px en 13 pantallas y nueve tamaños. Los diálogos son `<dialog>` nativos (foco atrapado, Escape). «Continuar» espera sin límite de tiempo (WCAG 2.2.1) |
| Privacidad | CSP sin terceros en `index.html` (ADR-0027); el registro de peticiones de las E2E sigue sin salidas del origen |
| Idioma | Textos nuevos en `es.ts`. `strings.test.ts` recorre ahora todos los niveles del archivo |
| Licencias | Sin dependencias nuevas |
| Navegadores | 95 E2E en verde y 19 omitidas a propósito, en los tres perfiles, en la PC de casa (2,9 min; antes del ajuste de velocidad, 120 en verde en 4,7 min). Por decisión del autor, la latencia corre a pedido (`npm run medir:latencia`), los cuatro temas de axe solo en Chromium escritorio, y los nueve tamaños y los varios días no se repiten en Pixel 7 |

## Incremento
- La calificación tiene tres niveles: «bien»; «difícil» con uno o dos errores en un carácter o una pista; «otra vez» con tres errores en un carácter o con el diccionario (ADR-0023). El respaldo pasa al formato 2 y lee el 1.
- La sesión intercala las etapas: después de la guía o el contorno, la palabra vuelve tres turnos más atrás (ADR-0024). La barra superior cuenta ejercicios.
- Bajo el lienzo están Ver trazos (guía y contorno), Pista (desde el contorno) y Diccionario. En la etapa evaluada, el diccionario pide confirmación y se abre en un diálogo sobre el ejercicio, que sigue en el mismo trazo (ADR-0025).
- Al terminar cada carácter, un mensaje dice cómo salió («Sin errores · valorado como “Bien”»). Al terminar la palabra se muestran la calificación y el próximo repaso, hasta pulsar «Continuar».
- La barra superior dice «Aprendizaje» o «Repaso».
- El ritmo fija las palabras nuevas por día (ADR-0026). Inicio sigue el diseño de Penpot, sin el enlace al diccionario: la tarjeta «Hoy» y, sin nada pendiente, «Todo al día» con la fecha del siguiente repaso y «Aprender caracteres nuevos».
- El resumen sigue el diseño de Penpot: repasadas, aciertos a la primera, nuevas, las palabras nuevas de hoy y el próximo repaso.
- Los repasos se escriben siempre en blanco, también cuando vuelven por «otra vez». Antes, una tarjeta que nunca se había escrito bien entraba en el contorno (§3.4; revisión del ADR-0018 pedida por el autor).
- Política de seguridad de contenido sin terceros (ADR-0027).
- Las animaciones de las palabras de varios caracteres van una por una, y el diccionario mantiene fijos el título, la búsqueda y los filtros.

## Decisiones
- **ADR-0023** (aceptado por el autor antes del sprint): calificación en tres niveles.
- **ADR-0024** (propuesta; el autor eligió la distancia de 3 turnos): cola intercalada; revisa el ADR-0018.
- **ADR-0025** (propuesta): herramientas del lienzo; sustituye las reglas 3 a 5 del ADR-0021.
- **ADR-0026** (aceptado por el autor): cupo diario de palabras nuevas; precisa el ADR-0011.
- **ADR-0027** (propuesta): política de seguridad de contenido en `index.html`.
- Decisiones del autor al planear el sprint: distancia de 3 turnos, «Continuar» al terminar la palabra, cupo por día local y la regla del diccionario explicada en Inicio y en el diálogo. Al cerrar el sprint, el autor pidió quitar de Inicio la nota y el enlace «Ver el diccionario» (`7488a89` / `e7049e4`); la regla queda solo en el diálogo (ADR-0025).
- Propuestas a la especificación: se actualizan la n.º 12 y la n.º 14, y se agrega la n.º 15.

## Desviaciones
1. **Inicio no tiene la racha ni los últimos caracteres aprendidos** de Penpot. Son de HU-09 y RF-11 (sprint 5).
2. **El resumen dice «repasadas» donde Penpot dice «practicados»**, porque HU-07 pide las repasadas y las nuevas por separado. Se omitió el sello del título.
3. **Penpot no tiene componente de diálogo.** Se usa `<dialog>` nativo (ADR-0025) y se propone agregarlo a Penpot (propuesta n.º 12).
4. **La instalación de la PWA se verificó con los criterios de Chromium**, no en un teléfono físico. La prueba de humo en Android queda para el autor y para el sprint 6, con el SDK instalado.
5. **E2E más cortas por decisión del autor** (`385239c` y `fb760ce`): un worker por núcleo con paralelismo total; HU-14 a pedido; axe en cuatro temas solo en Chromium escritorio; tamaños y varios días sin repetir en Pixel 7. Firefox tiene un reintento: con la suite completa en paralelo, a veces cierra la página durante axe («Page crashed»), aunque la prueba sola pasa 6 de 6. Playwright lo reporta como «flaky».
6. **`font-src` admite `data:`**, porque Vite incrusta las fuentes recortadas más pequeñas (ADR-0027).
7. **La CSP dejó sin estilos el servidor de desarrollo.** Lo detectó el autor durante el cierre: con `npm run dev`, Vite inyecta el CSS como `<style>` en línea y `style-src 'self'` lo bloqueaba. Las E2E no lo vieron porque prueban la compilación (`vite preview`). Se arregló con un plugin que relaja `style-src` solo en `vite serve` (`d980c15` / `3d1aaca`, revisión del ADR-0027).
8. **Pruebas que entraron con el código, sin su commit en rojo:**
   - La prueba del componente `dialogo()` (`af8e084`).
   - Las de `localDaysBetween` y `plural`, que son utilidades para la interfaz de Inicio y del resumen (`7bf53c6`).
   - Dos correcciones de las propias E2E en las commits en verde: la carrera del doble clic en «Continuar» y un orden que el reloj fijo volvía empate (`7bf53c6`); y el selector de 爸爸 en la prueba de tamaños (`ae71357`).

## Retrospectiva
- **Lo que funcionó:**
  - Poner primero las reglas en el dominio (`grading`, `session`, `canvas-tools`, `character-attempt`). Las fases de interfaz fueron cortas porque solo conectaban reglas ya probadas.
  - El reloj sustituto de Playwright (`page.clock.setFixedTime`) permitió una E2E de tres días con el FSRS real, sin sembrar tarjetas a mano.
  - La prueba de los nueve tamaños en todas las pantallas encontró dos fallas que la revisión visual no había visto.
  - Preguntar al autor cuatro decisiones antes de escribir código evitó rehacer la cola y el cierre de la palabra.
- **Lo que no funcionó:**
  - Con el reloj fijo, todos los repasos de una sesión ocurren en el mismo instante. La primera versión de la E2E esperaba un orden que en realidad era un empate.
  - Las pruebas en rojo de interfaz son casi todas E2E, que solo corren en la PC de casa. El ciclo rojo-verde de las fases de interfaz es más lento que el del dominio.
  - El ADR-0018 dejaba entrar repasos en el contorno, contra el §3.4 y contra una alternativa que el mismo ADR descartaba. Lo vio el autor, no una prueba: ninguna prueba enunciaba «un repaso nunca tiene contorno». Al escribir un ADR hay que convertir sus alternativas descartadas en pruebas.
  - El ADR-0027 se pensó solo para la compilación y rompió el servidor de desarrollo. Un cambio en `index.html` afecta a `vite serve` y a `vite build`; hay que probar los dos.
  - La suite E2E pasó de 6,6 a 2,9 min sin perder cobertura en Chromium escritorio: medir por archivo (reporte JSON) mostró que axe y la latencia eran más de la mitad del tiempo.
- **Para el siguiente sprint:**
  - Ajustes y primer uso (sprint 5): selector de tema, restablecer, ritmos 5/10/15 de Penpot frente a 5/10/20 (propuesta n.º 9), racha y avances por nivel (HU-09), y voz (HU-18).
  - Que el autor revise los ADR-0024, 0025 y 0027 y las propuestas n.º 12 a 15.

## Commits
| Commit | Tipo | Resumen |
|---|---|---|
| `e836105`, `5038665`, `ea6aa03` | documentos | ADR-0023 y propuestas n.º 13 y 14 (antes de abrir el código) |
| `279bdcb` / `16adeb0` | rojo / verde | Calificación en tres niveles y respaldo en formato 2 (ADR-0023) |
| `558c47c` / `012ada8` | rojo / verde | Cola intercalada por turnos (ADR-0024) |
| `c74ec9e` | documentos | Estado del ADR-0024 |
| `e6388b2` / `af8e084` | rojo / verde | Pista y Diccionario; sin Deshacer ni Pinyin (ADR-0025) |
| `740f2cc` / `4e9ebb6` | rojo / verde | Mensaje al terminar el carácter y cierre con el próximo repaso |
| `bedde58` / `d16d6fa` | rojo / verde | Etiqueta «Aprendizaje» o «Repaso» |
| `a17eb05` / `7bf53c6` | rojo / verde | Cupo diario, Inicio y «Todo al día», resumen y E2E de varios días (ADR-0026) |
| `1f435af` / `456a6cc` | rojo / verde | CSP, inyección, recorrido sin red e instalación (ADR-0027) |
| `a4823f9` / `ae71357` | rojo / verde | Animación en cadena, diccionario fijo y nueve tamaños |
| `d980c15` / `3d1aaca` | rojo / verde | La CSP admite los estilos en línea solo en el servidor de desarrollo (ADR-0027) |
| `7488a89` / `e7049e4` | rojo / verde | Inicio sin la nota ni el enlace del diccionario (revisión del autor) |
| `625f155` / `e2856b5` | rojo / verde | Los repasos se escriben siempre en blanco, sin contorno (§3.4, revisión del ADR-0018) |
| `385239c` | pruebas | E2E en paralelo, un worker por núcleo |
| `fb760ce` | pruebas | Recortes de las E2E pedidos por el autor y reintento de Firefox |
| cierre | documentos | Informe del sprint, trazabilidad, CHANGELOG y proceso |
