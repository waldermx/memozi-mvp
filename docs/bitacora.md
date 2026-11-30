# Bitácora del proyecto MemoZi MVP

> **Nota del 2026-11-30.** Esta bitácora conserva el registro de la primera sesión, hasta la etiqueta `borrador-haiku`. Desde la auditoría por sprints, el estado vigente de cada requisito está en `docs/trazabilidad.md`, el proceso en `docs/proceso-spec-driven.md` y cada sprint en `docs/sprints/`. Donde esta bitácora diga «cumple» y la matriz diga otra cosa, manda la matriz: por ejemplo, HU-01 tiene lecciones provisionales en orden alfabético.

Registro del proceso de principio a fin. Cada historia del backlog (Tabla 3 del diseño) tiene una entrada con lo que se hizo, los commits, las pruebas que la cubren, el requisito o criterio que cumple y su estado real. Los commits con `test(...)` son el paso en rojo de cada historia; el siguiente, `feat(...)` o `fix(...)`, es el paso en verde.

## Registro de sesión

**2026-11-27, inicio.** Se creó el repositorio nuevo en `~/Desarrollo/memozi-mvp` (rama `main`). El proyecto viejo `~/Desarrollo/memozi` no se tocó.

**Diseño en Penpot: no disponible.** Las herramientas `mcp__penpot__*` no estaban cargadas en esta sesión y la búsqueda no encontró ninguna. No se inventó el diseño visual: la interfaz es provisional (ADR-0012) y debe revisarse contra los componentes de Penpot cuando se conecte el plugin (`npx -y @penpot/mcp@2.19.1`, y abrir `http://localhost:4400/manifest.json` en el archivo y darle «Connect»).

**Conexión de Nutrition-mcp.** Falló con HTTP 502 durante la sesión; no afecta a este proyecto.

**Decisiones tomadas sin consultar** (todas quedan en un ADR o en esta bitácora):
- Ritmos de 5, 10 y 20 palabras nuevas por sesión, y lecciones de 10 palabras: ADR-0011, propuesta.
- Tablas de palabras curadas a mano y validadas contra CC-CEDICT, porque la lista de HSK de la fuente pública tenía errores de pinyin (听, 读, 上, 都, 几, 那). Ver ADR-0013.
- Pinyin en forma de citación: 不客气 se escribe `bù kè qi`, y 前面 como `qián miàn`, para coincidir con CC-CEDICT.
- FSRS-6 mediante la API heredada de ts-fsrs: ADR-0010.
- Interfaz sin framework: ADR-0012.

**Limitación de medición.** La latencia del trazo (RNF-02) se midió en el navegador de desarrollo, no en el teléfono de referencia (decisión 29 del diseño). Ver HU-14.

## Historias

### HU-01. Ver las palabras de HSK 1 por lección
- **Qué se hizo:** catálogo que lee `palabras.json` en orden de lección; diccionario con las 15 lecciones, cada palabra con su forma, pinyin y significado en español.
- **Commits:** `3ebe047` (test), `6bcfa87` (catálogo), `61d9cb4` (pantallas), `982bf2e` (diccionario).
- **Pruebas:** `tests/integration/package-catalog.test.ts`; `tests/integration/content-package.test.ts` (150 palabras, 15 lecciones de 10); E2E de búsqueda en `diccionario.spec.ts`.
- **Cubre:** RF-01, criterio 2 de la Tabla 15.
- **Estado:** cumple. La lista funciona sin conexión (RNF-01).

### HU-02. Practicar un carácter con trazos de guía que desaparecen por etapas
- **Qué se hizo:** tres etapas (guía, contorno, lienzo) con Hanzi Writer; aviso ámbar con ícono y texto ante un trazo equivocado; pista tras tres errores en el mismo trazo (`showHintAfterMisses: 3`); animación del orden con «Ver orden de los trazos».
- **Commits:** `3ebe047`/`6bcfa87` (cargador), `61d9cb4` (adaptador y sesión), `5d9b6da` y `f3d099f` (E2E).
- **Pruebas:** E2E «un trazo equivocado muestra el aviso ámbar» y «una palabra nueva recorre guía, contorno y lienzo»; la regla de calificación en `tests/unit/domain/grading.test.ts`.
- **Cubre:** RF-03, RF-04. Criterio 4 de la Tabla 15.
- **Estado:** cumple en el navegador de prueba. Pendiente: que la pista aparezca con un trazo equivocado en el teléfono físico; la prueba E2E no la verifica todavía.

### HU-03. Qué repasar hoy
- **Qué se hizo:** cola con repasos vencidos del más atrasado al más reciente y después palabras nuevas hasta el límite del ritmo; el límite nunca recorta los repasos.
- **Commits:** `bc54df8` (test), `079ec10` (cola); `84697c2` (caso de uso `prepareSession`).
- **Pruebas:** `tests/unit/domain/queue.test.ts` (6 casos); `tests/unit/application/study.test.ts` (ritmo guardado y orden).
- **Cubre:** RF-02, criterio 3 de la Tabla 15.
- **Estado:** cumple.

### HU-04. Escribir de memoria y que la aplicación califique
- **Qué se hizo:** la calificación sale de los trazos (Tabla 6): «bien» sin errores ni pistas, «otra vez» en cualquier otro caso y ninguna si se sale antes de terminar. Las palabras de varios caracteres se califican al terminar el último; los errores se guardan por carácter. Una palabra con «otra vez» vuelve al final de la cola.
- **Commits:** `605eb1a` (test), `79bbb78` (regla); `7eddc11`/`84697c2` (casos de uso); `a80d10f`/`4cef504` (sesión).
- **Pruebas:** `tests/unit/domain/grading.test.ts` (6); `tests/unit/domain/session.test.ts` (6); E2E de repaso y de trazo equivocado.
- **Cubre:** RF-05. ADR-0005.
- **Estado:** cumple, con una brecha: la fecha del próximo repaso aparece en el resumen de la sesión, no después de cada palabra como pide el texto de HU-04. Queda para un ajuste de interfaz.

### HU-05. Guardar el progreso solo
- **Qué se hizo:** cada repaso se guarda al terminar la palabra, con identificador UUID; la tarjeta se recalcula desde sus repasos.
- **Commits:** `787bd2f` (test), `9007c00` (IndexedDB); `84697c2` (registro).
- **Pruebas:** `tests/integration/indexeddb-progress.test.ts` (persistencia entre aperturas, idempotencia, listado de tarjetas); `tests/unit/application/study.test.ts`.
- **Cubre:** RF-06, RNF-06. ADR-0001, ADR-0004.
- **Estado:** cumple.

### HU-06. Usar la aplicación sin internet
- **Qué se hizo:** service worker con el precaché completo (aplicación y paquete); manifiesto instalable en español.
- **Commits:** `60d3c14` (PWA), `5d9b6da` (E2E).
- **Pruebas:** E2E «la aplicación funciona sin conexión después de la primera carga» en tres perfiles.
- **Cubre:** RF-07, RNF-01. ADR-0014.
- **Estado:** parcialmente verificado. Pendiente: instalación real en Android (no hay teléfono conectado) y en Chrome de escritorio con el aviso de instalación.

### HU-07. Resumen al terminar
- **Qué se hizo:** resumen con palabras repasadas, nuevas, aciertos a la primera y próximo repaso; sin mensajes de culpa; una sola acción para volver al inicio.
- **Commits:** `a80d10f` (test), `4cef504` (resumen); `61d9cb4` (pantalla).
- **Pruebas:** `tests/unit/domain/session.test.ts` (resumen); E2E de repaso y de palabra nueva.
- **Cubre:** RF-08.
- **Estado:** cumple.

### HU-08. Empezar sin cuenta con una práctica guiada
- **Qué se hizo:** bienvenida de tres pasos (bienvenida, ritmo con tres opciones, práctica con 一); omitir aplica los valores predeterminados y lleva al inicio.
- **Commits:** `379cae4` (flujo), `f3d099f` (E2E).
- **Pruebas:** E2E «el primer uso guía al estudiante hasta una práctica con 一» y «navega por la barra…» (usa Omitir).
- **Cubre:** RF-10.
- **Estado:** cumple. Se corrigió un error encontrado en la prueba: «Omitir» llevaba al paso 3 en vez de al inicio.

### HU-09. Ver mis avances
- **Qué se hizo:** aprendidas, por repasar, nuevas y actividad de 30 días desde el registro local.
- **Commits:** `9b9d008` (test), `fea017f` (cálculo); `379cae4` (pantalla).
- **Pruebas:** `tests/unit/domain/progress-overview.test.ts` (2 casos, con fecha inyectada).
- **Cubre:** RF-11.
- **Estado:** cumple. El desglose «por nivel» se muestra como total de HSK 1, porque solo hay ese nivel.

### HU-10. Buscar una palabra y ver su ficha
- **Qué se hizo:** búsqueda por carácter, por pinyin sin tonos o sin espacios y por español (sin mayúsculas ni acentos); ficha con la animación del orden de los trazos y práctica que no registra repasos (ADR-0015).
- **Commits:** `1976b23` (test), `26a8a92` (búsqueda); `982bf2e` (ficha); `78451ff` (E2E).
- **Pruebas:** `tests/unit/domain/search.test.ts` (4); E2E `diccionario.spec.ts`.
- **Cubre:** RF-12.
- **Estado:** cumple. La búsqueda por diagrama de trazos no existe (no estaba en el alcance).

### HU-11. Ajustar el ritmo, el tema y la mano dominante
- **Qué se hizo:** ritmo (relajado, estándar, intensivo), tema (Calma y Calma oscuro), mano dominante y tamaño del texto; cada uno con como máximo tres opciones; se guardan al instante.
- **Commits:** `379cae4` (pantalla), `9007c00` (persistencia), `9fae446` (corrección: el tema tenía cuatro opciones, y Pop y Té son RF-17).
- **Pruebas:** `tests/unit/domain/settings.test.ts`; `tests/integration/indexeddb-progress.test.ts` (ajustes); E2E «navega por la barra, guarda ajustes y rechaza un respaldo dañado».
- **Cubre:** RF-13, RF-17 en su variante oscura.
- **Estado:** cumple. La mano dominante se guarda pero todavía no cambia la disposición de la pantalla; queda para el diseño de Penpot.

### HU-12. Exportar e importar el progreso
- **Qué se hizo:** archivo con versión de formato, fecha, ajustes y repasos; validación antes de escribir; fusión por identificador sin duplicados, idempotente; aviso tras 14 días sin respaldo.
- **Commits:** `fab0afd` (test), `7aa4276` (formato y fusión); `379cae4` (pantalla); `f3d099f` (E2E de archivo dañado).
- **Pruebas:** `tests/unit/domain/backup.test.ts` (5); `tests/unit/application/backup-use-cases.test.ts` (4); E2E de respaldo dañado.
- **Cubre:** RF-14. ADR-0016.
- **Estado:** cumple. Pendiente: probar la descarga del archivo en un teléfono.

### HU-13. Instalar desde Google Play, F-Droid o GitHub
- **Estado:** no iniciada. Requiere Capacitor, el SDK de Android y un teléfono para la prueba de humo. Queda para el sprint 6 y depende de la medición de HU-14 (ADR-0002).

### HU-14. Medir la latencia del trazo en el teléfono de referencia
- **Qué se hizo:** la prueba `tests/e2e/latencia.spec.ts` mide el tiempo entre el fin de cada trazo y la aparición de su resultado en el DOM de Hanzi Writer. Se ejecuta en Chromium de escritorio, Firefox y Chromium emulando Pixel 7.
- **Resultados en el navegador de prueba (dos trazos por perfil), última ejecución:** mediana de 26,2 ms en Chromium de escritorio; 7,8 ms en Chromium emulando Android; 7,0 ms en Firefox de escritorio. Entre ejecuciones la mediana osciló entre 7 y 26 ms, así que la cifra depende de la carga del equipo. Estos números no sustituyen la medición en el teléfono de referencia, y con dos trazos la muestra es pequeña.
- **Estado:** **pendiente**. Falta la medición en el teléfono físico. Si supera 100 ms, ADR-0002 se sustituye. Hasta entonces, ADR-0002 sigue como propuesta.

### HU-15. Generar el paquete de contenido de forma reproducible
- **Qué se hizo:** `npm run content:build` descarga las fuentes fijadas, verifica su SHA-256, valida cada palabra contra CC-CEDICT y cada carácter contra Make Me a Hanzi, y no escribe nada si hay errores. Produce 150 palabras, 15 lecciones, 178 caracteres y las licencias de los datos.
- **Commits:** `ebe363b` (test en rojo), `15fa171` (generador), `c3ca78a` (paquete publicado y prueba de integración).
- **Pruebas:** `tests/unit/content/pinyin.test.ts`; `tests/integration/content-build.test.ts`; `tests/integration/content-package.test.ts`.
- **Verificación de reproducibilidad:** regenerar produce los mismos bytes (mismos hashes SHA-256 de `palabras.json` y `caracteres.json`).
- **Cubre:** RNF-09. ADR-0006, ADR-0013.
- **Estado:** cumple para HSK 1. HSK 2 y 3 (RF-15) no están hechos: exigen traducir unas 300 palabras más.

### HU-16. Guía de contribución y pruebas con un comando
- **Qué se hizo:** `npm run ci` corre tipos, lint, pruebas con cobertura y licencias. El flujo de GitHub Actions (`.github/workflows/ci.yml`) añade el paquete y el extremo a extremo.
- **Commits:** `afc0554`.
- **Pruebas:** la propia `npm run ci`, que pasó: 80 pruebas, cobertura del núcleo de 97,8 % de líneas (umbral 90 %), licencias compatibles con AGPLv3.
- **Estado:** parcial. Falta `CONTRIBUTING.md` (está en el README como pendiente) y el flujo no se ha ejecutado en GitHub porque el repositorio no tiene remoto (no se hizo push, por instrucción).

### HU-17. Sitio que explique la aplicación
- **Estado:** no iniciada (sprint 7). Requiere Netlify y decidir el dominio.

### HU-18. Escuchar la pronunciación
- **Estado:** no iniciada (Could, sprint 5). Se puede hacer con la voz del sistema (`speechSynthesis`) sin servicios de terceros, cuando el dispositivo tenga una voz en chino.

### ÉP-01. Sincronización
- **Estado:** fuera del MVP (Won't). El formato de los repasos y la fusión ya la admiten (ADR-0007).

## Requisitos no funcionales: estado

| Clave | Estado | Evidencia |
|---|---|---|
| RNF-01 Sin conexión | Verificado en el navegador de prueba | `sin-conexion.spec.ts` |
| RNF-02 Respuesta del trazo | Pendiente en el teléfono | `latencia.spec.ts` (ver HU-14) |
| RNF-03 Respuesta de la interfaz | No medido en el teléfono | Pendiente |
| RNF-04 Accesibilidad | Parcial: objetivos de 48 px, nombres de controles y texto ampliable; falta la revisión con lector de pantalla y el contraste de todos los estados | Revisión manual pendiente |
| RNF-05 Privacidad | Verificado | `sin-conexion.spec.ts` (ninguna petición fuera del origen) |
| RNF-06 Integridad | Verificado | `indexeddb-progress.test.ts`; `backup-use-cases.test.ts` |
| RNF-07 Mantenibilidad | Verificado | `dependency-rule.test.ts`; cobertura del núcleo 97,8 % de líneas |
| RNF-08 Portabilidad | Parcial: Chromium y Firefox de escritorio, y Chromium emulando Android; APK pendiente | E2E en tres perfiles |
| RNF-09 Licencias | Verificado en CI | `npm run licencias` |
| RNF-10 Localización | Verificado | `strings.test.ts` |
| RNF-11 Seguridad del cliente | Parcial: los textos se insertan como texto, no como HTML; falta cabecera de política de contenido en Netlify | `src/ui/dom.ts` |

## Definición de terminado (Tabla 4): cumplimiento al cierre

- Código: cambios en la rama `main` con commits pequeños. No hay push ni solicitud de cambios (sin remoto, por instrucción).
- Pruebas: la lógica nueva del núcleo tiene pruebas; cobertura de líneas 97,8 %.
- Sin conexión, privacidad, idioma: ver la tabla anterior.
- Navegadores: Chrome para Android (emulado) y Firefox de escritorio (E2E). Falta la prueba en un teléfono real.
- Publicación: sin vista previa de Netlify (sin cuenta ni remoto).
