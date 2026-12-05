# Sprint 7. Contenido y cierre

- **Rama:** `sprint-7-contenido` (desde `main` en `sprint-6`, `f818551`)
- **Fechas:** del 2026-12-01 al 2026-12-03
- **Objetivo:** ampliar el contenido (audio de audio-cmn, HSK 4 a 6, lecciones por tema, ficha con radical, origen y significado), alinear la app con Penpot y preparar HU-17 sin el dominio. El sprint se cerró con la revisión del 2026-12-03 (`informe-app.md`, hallazgos H-01 a H-28), cuyos arreglos de repositorio entran aquí.

Este documento junta el plan del sprint (antes en `docs/sprints/sprint-7-plan.md`, que se borra al cerrar, como decía el propio plan) y los pedidos n.º 32 a 37 de `docs/pendientes.md`, que se hicieron en este sprint (H-18).

## Punto de partida
| # | Fuente | Hueco |
|---|---|---|
| 1 | Pedido n.º 32 | El APK no tenía voz, y la PWA dependía de la voz del sistema |
| 2 | Idea I-1 (solo HSK 2.0) | Solo HSK 1 a 3 |
| 3 | Pedido n.º 33 y propuesta n.º 7 | Las lecciones eran bloques de 10 palabras en el orden de la lista (ADR-0011) |
| 4 | Penpot (B1 y B2) y pedido n.º 37 | La ficha no tenía radical, origen ni significado de cada carácter |
| 5 | Tabla 5 | HU-17: el sitio sin terceros, `frame-ancestors` y la política de privacidad |
| 6 | Revisión del 2026-12-03 | 28 hallazgos sobre el código, la documentación y su relación con la tesis |

## Decisiones del autor al planear el sprint (2026-12-01)
**Audio**
- La fuente es audio-cmn: grabaciones de Yue Tan bajo CC BY-SA 3.0 Estados Unidos.
- Las palabras sin audio se quedan sin audio por ahora, también en HSK 4 a 6 (opción A del ADR-0036).
- Calidad de 64k (sesión C).

**Contenido y lecciones**
- HSK 4 a 6 entran en este mismo sprint.
- Las glosas se escriben con IA si no hay un diccionario chino-español abierto que sirva.
  - HISPACEDIC tiene licencia GPLv2. Solo se usaría si fuera «v2 o posterior», porque «solo v2» no es compatible con CC BY-SA.
- Cada traducción conserva la licencia de su fuente:
  - lo que sale de CC-CEDICT, CC BY-SA 4.0;
  - el «Origen» de Make Me a Hanzi, LGPL-3.0;
  - los títulos de los temas, CC BY-SA 4.0.
- Lo que se escriba con IA se declara.
- Los temas siguen el HSK Standard Course y las lecciones no se parten (sesión C).
  - Referencia al redactar: el mazo de Anki `RoelTim/mandarin-hsk-standardcourse-anki`, commit `8dbe3f6`, sin licencia, así que no se redistribuye.
  - Los libros del autor sirven para revisar.

**Penpot (tabla B)**
- Se agregan a la app:
  - B1, el radical con su significado;
  - B2, el «Origen» con «Leer más»;
  - B4, «Borrar búsqueda»;
  - B6, los estados de carga;
  - B9, tableta y escritorio.
- Se quitan de Penpot:
  - B3, el banner «Sin conexión»;
  - B5, «Ver el diccionario» en Inicio;
  - B7, la cuadrícula a elegir;
  - B8, el pincel con presión;
  - el panel «Ajustes rápidos» de la tableta.
- Se corrige Penpot en todo lo que la app ya decidió (grupo A del plan): «palabras» en vez de «caracteres», Ajustes, Cuenta, navegación, bienvenida, sesión, ficha, Avances, pantallas nuevas, diccionario y respaldo.

**Pendiente desde el plan:** el dominio del sitio (HU-17).

## Decisiones del autor durante el sprint y al cerrarlo
1. **HSK 4 a 6 integrados y versionados** desde la instalación, en lugar de la descarga por nivel (ADR-0041, que revisa el ADR-0037).
2. **Niveles en práctica** en lugar del «nivel de las nuevas» (ADR-0042).
3. **Calificación con cuatro notas** (pedido n.º 36, ADR-0023 revisado).
   - Al cerrar, el autor decidió que la regla no cambia.
   - Queda como pregunta abierta que un solo error ya baje de «Excelente» a «Bien».
4. **Retención objetivo de 0,85** (ADR-0045).
5. **Aprendizaje extra sin tope diario** (ADR-0050).
   - Chocaba con la Tabla 9 de la tesis («tope de uno al día»). La tesis se alineó el 2026-12-04 (T2/T6) y ya dice «sin tope diario» (nota del sprint 8, N-08).
6. **Avances con la mirada de Anki** (ADR-0049), que revisa los puntos 3 a 5 del ADR-0031.
7. **El contenido escrito con IA no se esconde** (ADR-0051).
   - Se dice dónde está y que falta su revisión humana.
   - Se corrige a mano en `content/data/*.psv` y el paquete se regenera.
8. **AGPL-3.0-only en todos lados** (H-05).
9. **El código muerto que dejó el sprint se retira en su propia commit** (`2ac28a6`, H-12).

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| RF-16, HU-18 (pedido n.º 32) | Pronunciación con grabaciones libres, también en el APK | `audio.test.ts`, `audio.spec.ts`, `content-build.test.ts`; ADR-0036 | Cumple. 26 palabras de HSK 1 a 3 y 484 de HSK 4 a 6 no tienen grabación |
| Idea I-1 (HSK 2.0) | HSK 4 a 6 con trazos, pinyin validado y licencias | `niveles-4-a-6.test.ts`, `catalogo-niveles.test.ts`, `niveles.spec.ts`; ADR-0037 y ADR-0041 | Cumple. Las glosas son un borrador con IA (ADR-0051) |
| RF-01, HU-01 (pedido n.º 33) | Lecciones por tema | `lecciones.test.ts`, `lessons.test.ts`, `diccionario.spec.ts`; ADR-0038 | Cumple. Falta la revisión del asesor de contenido sobre una muestra del reparto |
| HU-10 (B1, B2, pedido n.º 37) | Radical, origen y significado del carácter en la ficha | `ficha-origen.test.ts`, `ficha-origen.spec.ts`; ADR-0039 y ADR-0048 | Cumple. El texto es un borrador con IA (ADR-0051) |
| HU-17 | Política de privacidad | `privacidad.test.ts`, `acerca.test.ts`; `docs/privacidad.md`; `allowBackup="false"` en el APK | Parcial. Falta el sitio y `frame-ancestors`, que dependen del dominio |
| HU-04, RF-05 (pedido n.º 36) | Calificación | `grading.test.ts`, `sesion.spec.ts`; ADR-0023 revisado | Cumple, con desviación: cuatro notas en lugar de tres |
| B4, B6, B9 y el grupo A de Penpot | Alinear la app y Penpot | — | No se hizo. ADR-0040 reservado para B9 |

### Pedidos del autor

| # | Pedido | Verificación | Decisión |
|---|---|---|---|
| 32 (2026-12-01) | Audio propio | `audio.test.ts`, `audio.spec.ts` | audio-cmn en lugar de un modelo de voz. El piloto con Qwen3-TTS cortaba palabras como 一会儿. Va a 64k, con la voz del sistema como alternativa en la PWA (ADR-0036) |
| 33 (2026-12-01) | Lecciones por tema como los libros de HSK | `lecciones.test.ts`, `package-catalog.test.ts` | Temas guiados por el Standard Course en los seis niveles, sin partir las lecciones largas (ADR-0038) |
| 34 (2026-12-01) | Respaldo en el APK con «Guardar como» y «Abrir» | `respaldo.test.ts`, `importar.test.ts` | Hecho en el sprint 6. Falta probar la importación en el teléfono |
| 35 (2026-12-01) | No se podía salir desde el cierre de la palabra | `salir.spec.ts` (Chromium de escritorio y perfil Android) | `cerrar` se resuelve también al salir y la palabra terminada se conserva. Falta probarlo en el teléfono |
| 36 (2026-12-01) | Más margen de errores y reconocimiento del trazo más flexible | `grading.test.ts`, `character-attempt.test.ts` | Revisión del 2026-12-02 (`33654fa`, ADR-0023): <br>- sin pistas, 0 o 1 errores por palabra dan «excelente» y 2 dan «bien»; <br>- 3 o más errores, o una pista, dan «difícil»; <br>- desde el quinto error en un carácter, o con el diccionario o «No me lo sé», da «otra vez»; <br>- leniency de 1,15. <br>Falta revisar la tesis: §3.10.2, Tabla 8, Figura 15 y Anexos B y C |
| 37 (2026-12-02) | El significado de cada carácter en la ficha | `ficha-origen.test.ts`, `acerca.test.ts` | `significados.psv` cubre los 2 632 caracteres de HSK 1 a 6. Es un borrador con IA, pendiente de revisión (ADR-0048, ADR-0051) |

### Arreglos de la revisión del 2026-12-03 (Pista A)

| Hallazgo | Commits | Resultado |
|---|---|---|
| H-02 | commits por grupo; `--no-ff` a `main` | El trabajo del WT se dividió en commits por tema y `npm run ci` pasa |
| H-08 | `7713a89`, `88d7751` | Planificador versionado (`fsrs-6@r0.85`). Si la versión cambia, recalcula las tarjetas en una sola transacción |
| H-09, H-10 | `1b98ba8`, `d93825a` | Importación atómica. Formato 4 con agregadas y etapas; el 3 queda reservado |
| H-14 | `631258a`, `81fd5f0` | `allowBackup="false"` y exclusión de la transferencia. `docs/privacidad.md` resumida en «Acerca de» |
| H-11 | `ccf6399`, `4be5bca` | ADR-0040 reservada, ADR-0049 y ADR-0050 nuevas, 0046 y 0047 en la plantilla, sustituidas marcadas, índice regenerado y citas comprobadas |
| H-12 | `2ac28a6`, `fd0c99b` | Código muerto y textos sin uso retirados |
| H-20 | `d485ed5` | Un solo orden de repasos (`compareReviews`) |
| H-21 | `1977ba8` | `blocked`, `blocking` y `terminated` con aviso |
| H-22 | `2ac28a6` | El comentario de `grading.test.ts` nombra las cuatro notas |
| H-23 | `342eebb`, `22a9380` | Mensajes técnicos en inglés, con una prueba que los vigila |
| H-25 | `50dde70`, `ef8006a`, `03eefcc` | «Hola» la primera vez; «Ya me lo sé»; la descripción dice HSK 1 a 6 |
| H-26 | `5f44f3b` | `npm run test:coverage:capas` |
| H-05, H-28 | `627edea`, `3b4a0eb` | AGPL-3.0-only en el `LEEME.md` de cada paquete y en «Acerca de». `niveles.json`, reservado |
| H-07 | `af8c97b` y la matriz | ADR-0051 y la sección de alcance agregado en `docs/trazabilidad.md` |
| H-16, H-17, H-18, H-27 | docs | README, CI, CHANGELOG, trazabilidad, pendientes y guía de estilo en `design/` |
| H-19 | — | Pendiente: renombrar `origen` cambia datos guardados y el formato del respaldo |
| H-24 | — | Sin cambio: el arreglo era opcional |
| Corrida de cierre (E2E) | `a0f62c9`, `3811265`, `b6cc82f` | `sesion.spec.ts` buscaba «ocho» en toda la ficha, que ahora lo repite en el significado del carácter. Las cifras de «Hoy» en Inicio no contrastaban con el acento en Pop y Té (3,71:1 y 1,06:1); usan `--mz-on-accent-muted` y `design-tokens.test.ts` vigila ese par |

## Definición de terminado (Tabla 4)
Las cifras de esta sección se tomaron en la PC de casa al cerrar el sprint. Ver «Verificación final».

## Desviaciones
1. **Contenido escrito con IA sin revisión humana**, con errores de ejemplo (ADR-0051):
   - 子 «hijo; semilla; huevo»;
   - 菜 «verdura; platillo; malo»;
   - 北 «norte; ser derrotado»;
   - 车 «carro; vehículo; tornear»;
   - el origen de 墨: «Tiza hecha de tierra…».
2. **El alcance creció sin cambiar la especificación ni la tesis** (H-07). Lo agregado se lista en `docs/trazabilidad.md`. Nota del sprint 8 (N-08): la tesis se alineó el 2026-12-04 (T2/T6); la especificación sigue pendiente (C-1).
3. **Penpot y la app no se alinearon.** B4, B6, B9 y el grupo A quedan pendientes. El ADR-0040 se reserva para B9.
4. **HU-17 queda a medias.** Falta el sitio y `frame-ancestors`, que dependen del dominio.
5. **Cuatro notas en lugar de tres.** La tesis y la especificación dicen tres (H-01).
6. **El arranque no se volvió a medir con HSK 1 a 6** (RNF-03, pendiente n.º 46). Al abrir se leen unos 4,2 MB de JSON antes de quitar «Cargando…», y el service worker precachea unos 21 MB.

## Verificación final
Corrida en la PC de casa (i5-6500, openSUSE Tumbleweed) el 2026-12-04, sobre un clon limpio en `b6cc82f`:

- **`npm run ci`** (lint, tipos, pruebas y cobertura): pasa. 57 archivos y 539 pruebas.
  - Cobertura de `src/domain` y `src/application` (umbral del 90 %): sentencias 97,34 %, ramas 94,73 %, funciones 98,21 % y líneas 97,66 %.
- **Contenido reproducible:** `npm run content:build` no cambia nada en `public/content`.
- **Build:** pasa. Precaché de 619 archivos (21 180 KiB). JS principal de 170 kB (54 kB con gzip).
- **E2E (Playwright 1.65.1, tres perfiles):** 316 pasan, 38 se omiten a propósito, 0 fallan y 0 necesitaron reintento en Firefox. Tardaron 14,4 min.
  - La primera corrida, en `c79c48e`, dio 312 pasan y 4 fallan:
    - `sesion.spec.ts:112` en los tres perfiles: el localizador de «ocho» era ambiguo;
    - `accesibilidad.spec.ts:129` en el tema Pop: el contraste de las cifras de «Hoy».
  - Se arreglaron en `a0f62c9`, `3811265` y `b6cc82f` (tabla de arreglos).
- **Sin medir en este sprint:** el arranque en el teléfono con HSK 1 a 6, el peso del APK y la instalación de la PWA (pendiente n.º 46).

## Anexo A. Datos de la planeación (verificados el 2026-12-01)

Tal como quedaron en el plan. Después, la descarga por nivel de HSK 4 a 6 se cambió por niveles integrados (ADR-0041).

#### audio-cmn
- **Repositorio:** `github.com/hugolpz/audio-cmn`, commit `f759a0f18f27690742957619e1248ed91e9b3f2c`. Pesa 445 MB en total.
- **Archivos:** `24k-abr/hsk/cmn-{hanzi}.mp3`, 8 596 archivos (también vienen en 18k, 64k y 96k).
- **Licencia:**
  - El repositorio no tiene archivo LICENSE.
  - El readme de Shtooka, consultado en archive.org, dice «Copyright (c) 2009 Yue Tan… CC BY-SA 3.0 United States».
  - Las sílabas de Chen Wang dicen «CC-by-sa», sin versión.
- **Cobertura en HSK 1 a 3:** 569 de 595 palabras, 2,33 MB a 24k y 5,64 MB a 64k. Las 26 que faltan están en el ADR-0036.
- **Cobertura en HSK 4 a 6:** sin audio quedan 30 de 598, 106 de 1 300 y 348 de 2 500 palabras. El audio pesa 2,5, 5,3 y 9,7 MB a 24k.
- **Riesgo de lectura:** los archivos se nombran solo por el hanzi. Según CC-CEDICT, 71 palabras de HSK 1 a 3 tienen varias lecturas; las ~35 de riesgo se listan en el ADR-0036. El autor las escucha.

#### HSK 4 a 6
- **Fuente:** `wordlists/exclusive/old/{4,5,6}.json` de complete-hsk-vocabulary, el mismo commit `4ce901f` que ya usa `content/sources.json`.
- **Palabras:** 598, 1 300 y 2 500, en total 4 398.
- **Caracteres nuevos:** 453, 639 y 922, unos 2 014. Make Me a Hanzi tiene los trazos de todos.
- **Peso:** a unos 4,9 KB de trazos por carácter, son unos 10 MB más. Hay archivos que pasarían el tope de 5 MB por archivo de la precaché, de ahí la descarga por nivel:
  - HSK 1 a 3 sigue precacheado;
  - cada nivel de 4 a 6 se descarga desde Ajustes, con sus trazos y su audio, y se guarda para usarlo sin conexión.
- **Etimología de Make Me a Hanzi:** traen pista 541 de los 618 caracteres de HSK 1 a 3 y 2 439 de los 2 632 de HSK 1 a 6. Sin pista, la sección «Origen» no se muestra; 永, el ejemplo de Penpot, no tiene.

#### Standard Course
- **Fuente:** el mazo de Anki `github.com/RoelTim/mandarin-hsk-standardcourse-anki`, commit `8dbe3f6110282bbf062750205d91b3501dc2b5f1`. El archivo `HSKStandardCourse.apkg` tiene SHA-256 `4b5678c7d2423aa13fae7a7e8d596da744223a04a45482f6c62e9eb372da595b`.
- **Contenido:** 5 518 notas con los campos ID, Chinese, English, Pinyin, Example_chinese, Example_english, Level y Chapter.
- **Lecciones por nivel:** 15, 15, 20, 20, 36 y 40.
- **Sin licencia.** Por eso solo se usa como **referencia al redactar** y se cita en el ADR-0038, en «Acerca de» y en el README. No entra en la generación ni se redistribuye. El reparto que se versiona en `content/data/` es propio. Que no es una fuente oficial se declara como limitación.
- **Cobertura frente a nuestras listas:**

| Nivel | Palabras | Están en el mazo | En el mismo nivel |
|---|---|---|---|
| HSK 1 | 150 | 148 | 144 |
| HSK 2 | 147 | 144 | 137 |
| HSK 3 | 298 | 285 | 264 |
| HSK 4 | 598 | 585 | 513 |
| HSK 5 | 1 300 | 1 259 | 1 132 |
| HSK 6 | 2 500 | 2 378 | 2 307 |

- **Palabras que no caen solas en una lección:** las que faltan en el mazo, las que el libro enseña en otro nivel y las que salen en varias lecciones. Se asignan a mano al tema más cercano **dentro de su nivel oficial**, porque el nivel lo manda la lista oficial (ADR-0019).
- **Títulos:** el mazo solo trae números de lección. Cada tema se titula en español a partir de sus palabras.
- **Decisión del autor (2026-12-01, sesión C): las lecciones no se parten.** Cada lección queda como en el libro, aunque tenga de 35 a 62 palabras (HSK 5 y 6).
- **Los libros están descargados** (`~/Descargas/LibrosChino`, fuera del repositorio): HSK 1, 2 y 3 y los tomos A y B de HSK 4, 5 y 6. El reparto se revisa contra ellos y el mazo de Anki queda como apoyo. Los libros tampoco se redistribuyen: solo se citan (edición, editorial, año).
- **Revisión:** el asesor de contenido revisa una muestra del reparto.
- **El progreso no se pierde:** se guarda por palabra (el id es el hanzi). Solo cambia el orden de las palabras nuevas que vienen.

## Anexo B. Penpot frente a la app (plan del 2026-12-01)
El archivo de Penpot se lee por HTTP con el servidor MCP (`localhost:4401/mcp`, herramienta `execute_code`). Se llama «Nuevo Archivo 1» y tiene las páginas 00 a 08. Antes de escribir en Penpot se exporta una copia.

#### Grupo A: se corrige Penpot (la app ya decidió)
1. **«Caracteres» se cambia por «palabras»** (evaluación heurística A-01) en Inicio, Avances, Bienvenida 2, Resumen y la Ficha. Los ejemplos deben incluir palabras de varios caracteres.
2. **Ajustes:**
   - Se quitan «nivel de ayuda» (ADR-0028) y «Recordatorios».
   - Se agregan tamaño del texto, nivel de las palabras nuevas y restablecer.
   - Se quita el panel «Ajustes rápidos» de la tableta.
3. **Cuenta:** «Alex · Perfil guardado» pasa a «Sin cuenta».
4. **Navegación:** la píldora rodea solo el icono (pedido n.º 31).
5. **Bienvenida:** se agregan importar un respaldo y la pantalla de instalar («Llévala contigo»).
6. **Sesión:**
   - herramientas Pista y Diccionario (ADR-0025);
   - los diálogos de salir, de Ver trazos en el contorno y del diccionario;
   - «Continuar» al terminar una palabra;
   - «Ejercicio n de total».
7. **Ficha:** «Agregar a mi estudio» (ADR-0032), además de B1 y B2 de la tabla siguiente.
8. **Avances:** la actividad de 30 días, y «n de total» en el teléfono, como en la tableta.
9. **Pantallas nuevas:** «Acerca de y licencias», con el audio y el Standard Course citado, y el aviso de 14 días sin respaldo.
10. **Diccionario:** rejilla regular (pedido n.º 25) con encabezados de tema.
11. **Respaldo:** «Guardar como» y «Abrir» de Android (pedido n.º 34).
12. **Lo nuevo de este sprint:** la descarga de los niveles 4 a 6 y el estado «sin audio».

#### Grupo B: lo que Penpot tenía y la app no

| # | En Penpot | Decisión | Nota |
|---|---|---|---|
| B1 | Radical con su significado | Agregar a la app | El radical ya está en el paquete; el significado sale de CC-CEDICT |
| B2 | «Origen» con «Leer más» | Agregar a la app | Traducción con IA del inglés, con licencia LGPL-3.0 |
| B3 | Banner «Sin conexión» | Quitar de Penpot | Con el audio grabado, no falla nada sin conexión |
| B4 | «Borrar búsqueda» | Agregar a la app | |
| B5 | «Ver el diccionario» en Inicio | Quitar de Penpot | Duplica la barra de navegación |
| B6 | Estados de carga | Agregar a la app | También al descargar un nivel |
| B7 | Cuadrícula a elegir | Quitar de Penpot | |
| B8 | Pincel con presión | Quitar de Penpot | |
| B9 | Tableta y escritorio | Agregar a la app | Comparar capturas de las E2E contra Penpot, pantalla por pantalla, en `docs/penpot-app.md` |

El orden por riesgo y las notas de la sesión del plan están en la historia de git (`git show 18a86b4:docs/sprints/sprint-7-plan.md`).
