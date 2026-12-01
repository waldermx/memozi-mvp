# Sprint 6. Listo para otros

- **Rama:** `sprint-6-listo-para-otros` (desde `main` en `sprint-5`)
- **Fecha:** 2026-12-01
- **Objetivo (Tabla 5):** dejar la app lista para que la usen otras personas:
  - el APK con Capacitor (HU-13);
  - el repositorio público con su integración continua (HU-16);
  - las mediciones en el teléfono (RNF-02 y RNF-03);
  - los casos de la Tabla 7 para el respaldo (HU-12).

  Además, aplicar la revisión del autor a los ADR del sprint 5 y resolver sus pedidos n.º 25 a 31.

## Punto de partida
| # | Fuente | Hueco |
|---|---|---|
| 1 | Revisión del autor de los ADR del sprint 5 | Quitar el «nivel de ayuda» (ADR-0028). En el ADR-0025, «Ver trazos» en la etapa evaluada debía avisar y repetir la etapa. Aceptar los ADR-0024 y 0027, y dejar Ionic en el ADR-0020 como alternativa descartada |
| 2 | HU-13, ADR-0020 | No había proyecto de Android, ni SDK, ni llave de publicación |
| 3 | RNF-02, RNF-03, Tabla 14 | No había ninguna medición en un teléfono físico |
| 4 | HU-12, Tabla 7 | Faltaban el aviso de 14 días en Inicio, compartir el archivo y el caso de falta de espacio |
| 5 | HU-16, Tabla 4 (propuesta n.º 4) | El repositorio no tenía remoto, así que la CI nunca había corrido |
| 6 | `docs/pendientes.md` | Pedido n.º 25 (rejilla regular). Los pedidos n.º 26 a 30 llegaron durante el sprint, al probar el APK |

## Decisiones del autor al planear el sprint
1. **El cambio del ADR-0020** (Ionic como alternativa descartada) entra tal cual.
2. **«Ver trazos» en la etapa evaluada:**
   - al confirmar, la palabra se termina como práctica y vuelve tres turnos después en la misma etapa;
   - después, con el pedido n.º 28, esto se limitó al contorno.
3. **Audio propio con IA de OpenRouter,** revisando antes las licencias; si era mucho, a otro sprint. Pasó al sprint 7 (pedido n.º 32).
4. **Repositorio público en GitHub ahora,** en la cuenta `waldermx`.
5. **appId `com.gotreowen.memozi`** y llave de publicación real, fuera del repositorio.
6. **El teléfono del autor, conectado por USB,** para las mediciones.
   - Como no es de gama baja, se mide también con la CPU frenada ×4 y ×6, y se declara como desviación.
   - Con TalkBack, el asistente guía y el autor confirma lo que oye.

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| HU-13 | APK firmado con Capacitor y prueba de humo en el teléfono | `npm run apk:release` con la llave en `~/.config/memozi/` (certificado `dc4f…43f7`). En el teléfono: instalación, arranque, sesión, importar y exportar (`docs/mediciones/hu-13-apk.md`, ADR-0033) | Cumple |
| RNF-02 | Resultado del trazo en 100 ms o menos | `scripts/medir/telefono.ts`: p95 de 25 ms sin freno y de 63 ms con la CPU frenada ×6 (`docs/mediciones/rnf-02-03-telefono.md`) | Cumple, con desviación (el teléfono no es de gama baja) |
| RNF-03 | Interfaz en 400 ms o menos; arranque en frío en 3 s o menos | El cambio de pantalla más lento tardó 178 ms (×6); el arranque, de 0,5 a 0,9 s | Cumple, con desviación |
| HU-12, Tabla 7 | Aviso tras 14 días sin respaldo; guardar o compartir; falta de espacio | `backup.test.ts` (`backupReminderDue`), `respaldo.test.ts`, `importar.test.ts`, `respaldo.spec.ts`. En el APK, a mano, con «Guardar como»: guardar escribe el archivo en Descargas (11 KB, válido) y anota la fecha; cancelar no la anota | Parcial: falta probar en el teléfono la importación con el selector propio, porque el teléfono se desconectó antes de esa prueba (sprint 8) |
| HU-16 | Pruebas en menos de 2 min en cada solicitud de cambios | CI de GitHub: tipos, lint, pruebas unitarias con cobertura y licencias en 20 s; el contenido reproducible en 7 s; las E2E de los tres perfiles, aparte, en unos 6 min | Cumple |
| RNF-04 | Revisión con lector de pantalla | TalkBack en el teléfono, guiado por el asistente y confirmado por el autor: «está bien así». Con TalkBack activo no se puede escribir el carácter, porque TalkBack se queda con los gestos de un dedo. El autor lo deja así | Cumple, con una limitación conocida |

### Pedidos del autor

| # | Pedido | Verificación | Decisión |
|---|---|---|---|
| ADR-0028 | Quitar el ajuste «nivel de ayuda» | `settings.test.ts`, `study.test.ts`, `ajustes.spec.ts` | Las palabras nuevas vuelven a guía → contorno → en blanco. Los ajustes guardados con el campo viejo se leen sin él |
| ADR-0025 | «Ver trazos» avisa y repite la etapa | `session.test.ts` (`repeatStage`), `canvas-tools.test.ts`, `sesion.spec.ts` | Regla 7. Desde el n.º 28, solo en el contorno |
| 12 | El Atrás del sistema | `atras.test.ts`, `atras.spec.ts` | Hace lo que la X o «Volver» de cada pantalla. En la sesión pregunta antes de salir, y la app solo se cierra desde Inicio (ADR-0033) |
| 25 | Rejilla regular en el diccionario | `rejilla.spec.ts` (texto normal y muy grande) | Celdas cuadradas que crecen con el texto. El hanzi va en una línea y se achica según tenga de 1 a 4 caracteres. El pinyin se encoge sin bajar de 11 px y, si aun así no cabe, parte por sílabas. Vale también para «Últimas palabras aprendidas» |
| 26 | Las palabras de varios caracteres se ven mal en la consigna | `barras.spec.ts` (火车站 y 公共汽车 con la letra ampliada) | El recuadro crece con la letra y la palabra va en una línea |
| 27 | Barra superior fija | `barras.spec.ts` | Fija en toda la sesión y en las barras con título (Ajustes, Ficha, Acerca de). Cada pantalla nueva empieza arriba |
| 28 | «Ver trazos» en la guía no afecta | `canvas-tools.test.ts`, `sesion.spec.ts` | En la guía anima sin aviso y la etapa cuenta. En el contorno se mantienen el aviso y la repetición |
| 29 | El avance se perdía al salir del APK | `learning-progress.test.ts`, `study.test.ts`, `session-use-cases.test.ts`, `avance.spec.ts` | La etapa alcanzada por una palabra nueva se guarda al instante, y la sesión, al pasar a segundo plano (ADR-0034) |
| 30 | La barra de abajo salta al final del desplazamiento | `barras.spec.ts` | Sin el estiramiento de Android al pasar del borde. Con la letra al 130 %, las etiquetas se parten dentro de su botón |
| 31 | La etiqueta activa cruzaba el borde de su píldora con el texto grande (encontrado por el asistente) | `barras.spec.ts` (375 y 412 px, texto muy grande) | El autor lo dejó a criterio del asistente. La píldora rodea solo el icono, como en Material 3, y la etiqueta va debajo. Falta pasarlo a Penpot |
| 34 | En el APK, exportar no dejaba el archivo en un sitio que «Importar» encontrara (lo encontró el autor) | `respaldo.test.ts`, `importar.test.ts`; en el teléfono, «Guardar como» guarda y cancelar no anota la fecha | El autor eligió el selector de carpeta (SAF). Un plugin propio, sin dependencias, hace «Guardar como» y «Abrir»: con el campo de archivo, el WebView entregaba vacío el respaldo guardado en Descargas. Filesystem y Share salen. Falta probar la importación en el teléfono (sprint 8) |
| 32 | Audio propio | `docs/pendientes.md` | Se revisaron las licencias y se hizo un piloto con Qwen3-TTS, cuya calidad no convenció al autor. El autor eligió las grabaciones libres de audio-cmn (CC BY-SA). Pasa al sprint 7 |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde. Por primera vez corre también en GitHub Actions (propuesta n.º 4). Fusión local con `--no-ff` |
| Pruebas | 431 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: sentencias 98,19 %, ramas 94,61 %, funciones 99,35 % y líneas 97,97 % |
| Sin conexión | `sin-conexion.spec.ts` y `actualizacion.spec.ts` siguen en verde. En el APK todo va empaquetado y no se usa el service worker (ADR-0033) |
| Accesibilidad | axe sin violaciones en todas las pantallas. Controles de 48 px. La rejilla y la barra se probaron con el texto muy grande. Revisión con TalkBack en el teléfono |
| Privacidad | Sin peticiones a terceros. El piloto de audio llamó a OpenRouter desde la máquina del asistente, no desde la app |
| Licencias | Dependencias nuevas: `@capacitor/core`, `android`, `app` y `cli`, todas MIT. Filesystem y Share entraron y salieron en el mismo sprint (pedido n.º 34). CC-CEDICT se versiona bajo CC BY-SA 4.0 (ADR-0035) |
| Navegadores | Primera CI verde en GitHub (`2341b0f`, ejecución `46709679104`): 239 E2E en verde y 37 omitidas a propósito en Chromium de escritorio, Pixel 7 emulado y Firefox, en 5,6 min y sin inestables. La inestabilidad de Firefox se explica en las desviaciones |

## Incremento
- **APK de Android con Capacitor 9:**
  - firmado con la llave de publicación;
  - el Atrás del sistema funciona como en la app;
  - sin service worker;
  - el respaldo se guarda y se abre con los selectores «Guardar como» y «Abrir» de Android (pedido n.º 34);
  - versión de depuración aparte, con su propio appId.
- **El avance no se pierde:** la etapa de cada palabra nueva y la sesión se guardan aunque Android cierre la app.
- **«Ver trazos»:** en la guía anima libremente; en el contorno avisa y repite la etapa.
- **Se quitó el ajuste «nivel de ayuda».**
- **Interfaz:**
  - barras superiores fijas, y cada pantalla empieza arriba;
  - sin el estiramiento de Android al pasar del borde;
  - consigna de varias letras en una línea;
  - rejilla regular en el diccionario;
  - barra de abajo con la píldora solo en el icono.
- **Respaldo:** el aviso de 14 días cuenta desde el repaso más antiguo que no está en ningún respaldo y aparece también en Inicio con su botón. La fecha solo se anota si el archivo se guardó, y la falta de espacio se informa.
- **Repositorio público** `github.com/waldermx/memozi-mvp`, con su CI.
- **Medición en el teléfono:** `npm run medir:telefono`.

## Decisiones
- **ADR-0024 y ADR-0027:** aceptados por el autor.
- **ADR-0025:** aceptado con la regla 7, solo para el contorno.
- **ADR-0028:** el autor revocó la regla del nivel de ayuda.
- **ADR-0033** (propuesta): APK con Capacitor; lo que cambia dentro de la WebView, incluido el respaldo con el selector de documentos de Android.
- **ADR-0034** (aceptado por el autor en lo esencial): el avance de una palabra nueva no se pierde al cerrar la app.
- **ADR-0035** (propuesta): copia fijada de CC-CEDICT en el repositorio; revisa el ADR-0013.
- Propuestas nuevas n.º 25 a 30 a la especificación (`docs/proceso-spec-driven.md`, §6).

## Desviaciones
1. **El teléfono de las mediciones no es de gama baja.** Es un POCO X7 Pro (Dimensity 8400, 12 GB). La CPU frenada ×4 y ×6 lo aproxima, pero no frena la GPU, la memoria ni el almacenamiento. Falta repetir la medición en un teléfono de gama baja real.
2. **Firefox para Android no se probó.** No está instalado en el teléfono del autor (RNF-08).
3. **Navegadores (E2E):**
   - Firefox se caía («Page crashed», signal 11 en su proceso de contenido) al correr axe en el resumen y en «Todo al día» después de dos lienzos. Pasaba en 2 a 5 de cada 12 corridas, también en GitHub.
   - No depende de una regla de axe, y ya pasa con Playwright 1.65.1, el más reciente.
   - En Firefox, esas dos revisiones de axe se omiten (`2341b0f`). Chromium las sigue haciendo, y axe evalúa el mismo DOM en los tres navegadores.
   - Otras dos pruebas de Firefox (`ajustes.spec.ts`) agotaron el tiempo una vez con la suite completa en paralelo, y pasan solas 18 de 18.
4. **La primera CI de GitHub encontró dos errores que no se veían en casa:**
   - la URL de CC-CEDICT no era una instantánea fija (ADR-0035);
   - una prueba de la rejilla contaba renglones con una fórmula que dependía de la fuente china del sistema (`36d29a2`).
5. **Pruebas que cambiaron en verde:**
   - `atras.test.ts`, después de encontrar que Firefox salta las entradas del historial creadas sin interacción del usuario;
   - la medición y el lint de `barras.spec.ts`;
   - el accesorio de `inicio.test.ts`, por el nuevo campo `respaldo` de `homeView`.
6. **El audio propio pasó al sprint 7** (pedido n.º 32), como permitía la decisión del autor. El APK sigue sin voz, porque el WebView no tiene `speechSynthesis`.
7. **Pasos manuales pendientes:**
   - importar en el APK con el selector propio; el teléfono se desconectó antes de esa prueba y, por decisión del autor, se fusiona así y se verifica en el sprint 8;
   - pasar a Penpot la rejilla regular (n.º 25), la consigna (n.º 26) y la barra de abajo (n.º 31).
8. **El push lo hizo el autor.** El clasificador de permisos del asistente bloqueó el push al repositorio público, y el token de `gh` necesitó el permiso `workflow`.
9. **El MIUI «Game Turbo» del teléfono** muestra una ventana del sistema al abrir el APK. No es de la app.

## Retrospectiva
- **Lo que funcionó:**
  - La prueba rápida del APK al principio. En una hora mostró lo que no funciona en la WebView: no hay voz, exportar no hacía nada y Atrás cerraba la app. Así esos problemas entraron al sprint en vez de llegar al final.
  - Probar en el teléfono con la depuración remota del WebView. Confirmó el pedido n.º 29 antes de corregirlo: la base estaba vacía.
  - La versión de depuración con otro appId, que convive con la del autor sin tocar sus datos.
  - Medir con `input motionevent`, que pasa por la entrada real de Android, en lugar de eventos sintéticos de CDP.
  - Comparar voces con una página de escucha lado a lado: la decisión del audio la tomó el autor de oído y en minutos.
- **Lo que no funcionó:**
  - La primera corrida de la CI en GitHub falló dos veces por cosas que la máquina del autor escondía: una descarga en caché y una fuente instalada. Hay que correr la CI en un entorno limpio desde el primer sprint.
  - El asistente listó por error nombres de archivos personales del teléfono. Desde entonces solo filtra por `memozi`.
  - `tsx` agrega `__name()` a las funciones con nombre, y eso rompe `page.evaluate`. Se perdió una corrida.
  - La skill para abrir otra terminal usaba `gnome-terminal`, que no está instalado.
- **Para el siguiente sprint (7):**
  - audio con audio-cmn (ADR-0036), descargado por nivel;
  - lecciones por tema (n.º 33);
  - decidir con la asesora el alcance de HSK 4 a 6 (I-1);
  - un teléfono de gama baja para RNF-02;
  - Firefox para Android;
  - la revisión del autor de los ADR propuestos y de las propuestas n.º 16 a 30.

## Commits

| Commit | Tipo | Resumen |
|---|---|---|
| `2cf4fd8` | documentación | Ionic como alternativa descartada en el ADR-0020 |
| `a4de64f` / `29757df` | rojo / verde | Quitar el ajuste «nivel de ayuda» (revisión del ADR-0028) |
| `3e108bc` / `57bd2f0` | rojo / verde | «Ver trazos» avisa y repite la etapa (revisión del ADR-0025) |
| `ff5bc60` | documentación | Decisiones del autor sobre los ADR-0024, 0025, 0027 y 0028 |
| `1902e4f` | configuración | Proyecto de Android con Capacitor 9 |
| `ce9f181` / `1756b18` | rojo / verde | Atrás del sistema y sin service worker en el APK |
| `b4c9009` / `43ce0ee` | rojo / verde | «Ver trazos» en la guía sin aviso (n.º 28) |
| `2b5e9ee` / `0077da3` | rojo / verde | La etapa alcanzada y la sesión se guardan (n.º 29) |
| `2056899` / `ef82d9a` | rojo / verde | Barras fijas, sin estiramiento y consigna en una línea (n.º 26, 27 y 30) |
| `db4aadf` | documentación | ADR-0033, ADR-0034 y mediciones del APK |
| `d176cb4`, `3ee1cee`, `54c085c` | compilación | Firma de publicación, appId de depuración y plugins |
| `70ba181` / `a561763` | rojo / verde | Respaldo: aviso de 14 días, guardar o compartir, falta de espacio (HU-12) |
| `e63ff5e` / `4dc8645` | medición | `medir:telefono` y resultados de RNF-02 y RNF-03 |
| `720c1f7` / `f5c33de` | rojo / verde | Rejilla regular (n.º 25) |
| `a560c7e` / `dfe1c6f` | rojo / verde | Píldora solo en el icono (n.º 31) |
| `68c674f` | corrección | Copia fijada de CC-CEDICT (ADR-0035) |
| `8a17c1b` | CI | `checkout` y `setup-node` v7 |
| `36d29a2`, `2341b0f` | pruebas | Renglones por cajas en la rejilla; axe en Firefox tras la sesión |
| `c1bfd23` / `5b290b4` | rojo / verde | «Guardar como» de Android en el APK (n.º 34) |
| `479317f` / `bc386cf` | rojo / verde | «Abrir» de Android para importar en el APK (n.º 34) |
| `24f55a7` | documentación | README al día |
