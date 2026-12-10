# Changelog

Todos los cambios notables de este proyecto se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Sin publicar]

### Agregado
- Nuevo logotipo definitivo, elegido por el autor el 2026-12-09 (ADR-0054): MEMO en dos líneas y el carácter 记 (jì, «recordar») dibujado de modo que también se lee «Zi», con lo que MemoZi suena «memo sí». Es un mapa de bits; `design/logo-final/generar.sh` genera todos los tamaños.
- «Acerca de y licencias» muestra el logotipo y explica cómo se lee.
- Ícono «maskable» (`icono-maskable-512.png`), `apple-touch-icon.png` y `favicon-32.png`.

### Cambiado
- Los íconos de la PWA, el favicon y `icono.svg` pasan del isotipo 记 rojo y verde al nuevo logotipo; `background_color` del manifiesto es ahora `#AC2F2B`.
- El APK deja el ícono por omisión de Capacitor: íconos de lanzador, ícono adaptable con fondo `#AC2F2B` y pantallas de arranque con el logotipo (se verá al volver a compilar el APK).
- La precaché de la PWA incluye imágenes WebP.

## [0.1.0-alpha.1] - 2026-12-05

Primera versión publicable para probar con otras personas. Junta los sprints 1 a 8; el detalle de cada uno está en las secciones de abajo y en `docs/sprints/`. Notas de release: [`docs/release-0.1.0-alpha.1.md`](docs/release-0.1.0-alpha.1.md).

**Por qué es alpha**
- Trae HSK 1 a 6 (4 993 palabras), pero el contenido escrito con IA (glosas de HSK 2 a 6, significados, radicales, origen y títulos de HSK 5 y 6) no tiene revisión humana; la ficha lo marca (ADR-0051).
- No hay sitio de descarga ni tienda (HU-17 pendiente): la PWA se sirve desde `dist/` y el APK se compila desde el repositorio.
- El APK usa todavía el ícono por omisión de Capacitor, no el de MemoZi.
- El arranque (RNF-03) no se ha medido con HSK 1 a 6 en el teléfono, y varios ADR esperan la ratificación del autor.

**Resumen de los sprints**
- **Sprint 1:** núcleo con FSRS-6, vencimiento por día local, regla de dependencias en todas las capas, CI y medición de la latencia del trazo.
- **Sprint 2:** HSK 2 y 3 con el mismo proceso que HSK 1, sesiones guardadas, etapa de ayuda derivada y esquema de IndexedDB v2.
- **Sprint 3:** temas y componentes de Penpot, presentación de la palabra nueva, diccionario con filtros y ficha.
- **Sprint 4:** calificación por niveles, Pista y Diccionario en el lienzo, cola intercalada, Inicio y Resumen de Penpot y política de seguridad de contenido.
- **Sprint 5:** primer uso guiado, Avances, Ajustes, Cuenta, temas oscuros, voz del sistema y «Agregar a mi estudio».
- **Sprint 6:** APK con Capacitor, Atrás del sistema, respaldo con «Guardar como» y «Abrir» de Android, avance que no se pierde y repositorio público con CI.
- **Sprint 7:** HSK 4 a 6 integrados, grabaciones de audio-cmn, lecciones por tema, ficha con radical y origen, cuatro notas, retención 0,85 y Avances al estilo de Anki.
- **Sprint 8:** controladores de la interfaz con pruebas unitarias, marca de borrador de IA en la ficha y cinco correcciones del contenido.

### Quitado
- La tarjeta «Plan: Gratis / Pro · próximamente» de la Cuenta, con sus textos y estilos. El plan de pago queda como trabajo futuro condicionado a la adopción (ADR-0053, decisión del autor del 2026-12-05).

### Agregado
- ADR-0053: plan de pago como trabajo futuro, en estado «Aceptada». Precisa el ADR-0008.
- Versión `0.1.0-alpha.1` en `package.json` y `package-lock.json`; el APK la toma de ahí (`versionName`). Una prueba vigila que la versión, el CHANGELOG y las notas de release coincidan.

## Sprint 8 (etiqueta `sprint-8`), 2026-12-05

### Agregado
- La ficha dice, con una nota discreta junto al texto, qué es un borrador escrito con IA: la definición de HSK 2 a 6 y las notas de cada carácter (significado, radical y origen). El catálogo lo sabe por la fuente que publica el paquete (N-05, ADR-0051).
- 62 pruebas unitarias de los controladores de la interfaz, con jsdom y un lienzo falso (H-13, ADR-0052).
- ADR-0052: controladores de la interfaz con dependencias explícitas, en estado «Propuesta».

### Cambiado
- `startApp` solo compone siete módulos de `src/ui/controladores/` (contexto, apariencia, navegación, diálogos, respaldo, bienvenida y sesión); `app.ts` pasa de 1 011 a 369 líneas sin cambiar el comportamiento (H-13, ADR-0052).
- Contenido 1.2.1: significado de 子, 菜, 北 y 车 y origen de 墨 corregidos a mano en las tablas (H-07, N-04), y la fuente de las glosas de HSK 2 y 3 dice que son un borrador con asistencia de IA. Siguen pendientes de la revisión del autor.
- `migrateScheduler` agrupa los repasos por palabra una sola vez (`replayAll`), en lugar de filtrar la lista por cada palabra (N-09).
- Los colores de respaldo del lienzo salen del generador de tokens (`src/ui/tema/colores-respaldo.ts`, H-24).
- Los 14 ADR que se habían marcado «Aceptada» sin el autor vuelven a «Propuesta (implementada)»; el ADR-0014 dice que lo revisó el 0041 (N-06, N-12).
- RNF-03 queda «Parcial» en la matriz hasta medir el arranque con HSK 1 a 6 (N-07), y los textos que decían que la tesis choca con la Tabla 9 se actualizan (N-08).
- Regla de idioma de los identificadores en `CONTRIBUTING.md` (N-13); la descripción de `package.json` dice HSK 1 a 6; un solo rótulo «Agregado» en este archivo.

### Pendiente
- El renombre de `origen` en los repasos (H-19): cambia el formato del respaldo que describe la tesis. Ver `docs/pendientes.md`, n.º 39.
- La revisión humana del resto del contenido escrito con IA (ADR-0051) y medir el arranque con HSK 1 a 6 en el teléfono (RNF-03).

## Sprint 7 (etiqueta `sprint-7`), 2026-12-03

### Agregado
- HSK 4 a 6 integrados y versionados desde la instalación, con contenido 1.2.0: manifiesto con el SHA-256 de cada archivo y trazos compactos (ADR-0037 y ADR-0041). Sus glosas son un borrador escrito con IA.
- Pronunciación con las grabaciones de audio-cmn en los paquetes, en la PWA y en el APK. La voz del sistema queda como alternativa (ADR-0036).
- Lecciones por tema guiadas por el HSK Standard Course (ADR-0038).
- Ficha con el radical y su significado, el «Origen» de cada carácter y el significado de cada carácter por separado (ADR-0039 y ADR-0048).
- «No me lo sé» en el lienzo en blanco de los repasos (ADR-0044) y «Ya me lo sé» en la presentación de una palabra nueva (ADR-0046, respaldo v4).
- Niveles en la práctica en lugar del nivel de las nuevas: casillas en la bienvenida, botón del nivel en el diccionario y cola de nuevas por niveles (ADR-0042).
- Avances con la mirada de las estadísticas de Anki: Hoy, Tu colección, Repasos por día, Previsión a 30 días y Por nivel, más el mapa de calor en Inicio (ADR-0049).
- Aprendizaje extra: pregunta cuántas palabras nuevas estudiar, avisa de los repasos que generarán y no tiene tope diario (ADR-0050).
- «Acerca de» resume la política de privacidad (`docs/privacidad.md`) y tiene la tarjeta «Contenido escrito con IA» (ADR-0051).
- Avisos cuando otra pestaña tiene abierta una versión anterior de la base de datos, o cuando hay que recargar (H-21).
- `npm run test:coverage:capas` reporta aparte la cobertura de los adaptadores y de la interfaz (H-26).
- Guía de estilo copiada a `design/GUIA-DE-ESTILO.md` (H-27).

### Cambiado
- Calificación con cuatro notas, incluida «Excelente» (Easy de FSRS). «Otra vez» llega a los cinco errores por carácter (ADR-0023 revisado).
- Retención objetivo de FSRS en 0,85. El planificador se versiona como `fsrs-6@r0.85` y, si la versión cambia, recalcula todas las tarjetas al arrancar (ADR-0045).
- Una palabra trabajada no vuelve hasta el día local siguiente, y el último «otra vez» interrumpido queda pendiente (ADR-0047).
- La importación de un respaldo escribe todo en una sola transacción. El formato 4 incluye las agregadas y las etapas (H-09, H-10).
- El APK desactiva la copia automática de Android (H-14).
- Desempate de repasos con el mismo instante unificado en `compareReviews` (H-20).
- «Hola» la primera vez y «Hola de nuevo» después. La descripción de la PWA dice HSK 1 a 6 (H-25).
- Los mensajes técnicos de error están en inglés (H-23).
- La licencia del código se nombra como AGPL-3.0-only en todos lados, y el `LEEME.md` de cada paquete dice qué texto se escribió con IA (H-05, ADR-0051).
- Las cifras de «Hoy» en Inicio contrastan con el acento en los seis temas (RNF-04).

### Quitado
- La descarga por nivel de HSK 4 a 6, «Más niveles» en Ajustes (revisión del ADR-0037 por el ADR-0041). `niveles.json` se sigue generando, reservado (H-28).
- El código muerto de Avances (`progress-overview.ts`, cifras sin pantalla y `gradeReason`) y los textos sin uso (H-12).

### Pendiente
- La revisión humana del contenido escrito con IA (ADR-0051), el renombre de `origen` (H-19) y los diseños de tableta y escritorio (ADR-0040), y medir otra vez el arranque con HSK 1 a 6 (RNF-03). Ver `docs/pendientes.md` y `docs/sprints/sprint-7.md`.

## Sprint 6 (etiqueta `sprint-6`), 2026-12-01

### Agregado
- APK de Android con Capacitor 9 (`com.gotreowen.memozi`), firmado con una llave de publicación que no está en el repositorio. `npm run apk:debug` y `npm run apk:release` (HU-13, ADR-0033).
- El botón Atrás del sistema hace lo mismo que la X o «Volver» de cada pantalla. En la sesión pregunta antes de salir (pedido n.º 12).
- En el APK, exportar abre «Guardar como» de Android para elegir carpeta y nombre, e importar abre «Abrir» y lee el archivo con un plugin propio (pedido n.º 34).
- El aviso de respaldo aparece también en Inicio, con su botón «Exportar respaldo» (Tabla 7).
- Mensaje «Respaldo exportado» y aviso si no se pudo guardar, por ejemplo por falta de espacio.
- Repositorio público en GitHub con integración continua: tipos, lint, pruebas, licencias, contenido reproducible y E2E en tres perfiles (HU-16).
- `npm run medir:telefono` mide la latencia del trazo, la respuesta de la interfaz y el arranque en un teléfono por USB (RNF-02, RNF-03).

### Cambiado
- La etapa alcanzada por una palabra nueva se guarda al instante, y la sesión, al pasar a segundo plano: salir de la app ya no pierde el avance (pedido n.º 29, ADR-0034).
- «Ver trazos» en el contorno avisa, y si se confirma la palabra vuelve más adelante en la misma etapa. En la guía anima sin aviso (ADR-0025, pedido n.º 28).
- El aviso de 14 días cuenta desde el repaso más antiguo que no está en ningún respaldo, y no aparece el primer día.
- La fecha del último respaldo solo se anota si el archivo se guardó.
- Barras superiores fijas en la sesión, Ajustes, Ficha y Acerca de, y cada pantalla nueva empieza arriba (pedido n.º 27).
- Sin el estiramiento de Android al pasar del borde; con la letra ampliada, las etiquetas de la barra de abajo se parten dentro de su botón (pedido n.º 30).
- La consigna de las palabras de varios caracteres va en una línea y su recuadro crece con la letra (pedido n.º 26).
- El diccionario es una rejilla regular de celdas cuadradas que crecen con el texto (pedido n.º 25).
- La píldora de la pestaña activa rodea solo el icono, y la etiqueta va debajo (pedido n.º 31).
- CC-CEDICT se toma de una copia fijada en el repositorio (ADR-0035).

### Quitado
- El ajuste «nivel de ayuda»: las palabras nuevas siempre empiezan en la guía (revisión del ADR-0028).
- El service worker dentro del APK, donde los archivos ya están en el dispositivo (ADR-0033).

## Sprint 5 (etiqueta `sprint-5`), 2026-11-30

### Agregado
- Primer uso con las tres pantallas de Penpot: qué hace MemoZi (sin conexión y sin cuenta), nivel y meta diaria, y tema y modo, con «Saltar» y «Atrás». Después, la práctica guiada con 一 y «Llévala contigo», que ofrece instalar si el navegador lo permite y pide almacenamiento persistente (HU-08, Figura 2).
- Importar un respaldo desde la bienvenida, que entra directo al inicio (idea I-2 del autor).
- Avances con el diseño de Penpot: palabras aprendidas por nivel (con las por repasar y las nuevas), racha con la actividad de 30 días, previsión de repasos a 7 días y aciertos por semana, más el estado «Aún no hay datos» (HU-09, ADR-0031).
- Inicio con la racha de los últimos siete días y las últimas palabras aprendidas.
- Ajustes con el diseño de Penpot: tema y modo (claro, oscuro o sistema), tamaño del texto, nivel de ayuda, nivel de las palabras nuevas, ritmo, audio, reducir movimiento y restablecer con confirmación (HU-11, ADR-0028).
- Temas Pop oscuro y Té oscuro, creados en Penpot y exportados con contraste AA (RF-17).
- Cuenta con el diseño de Penpot, sin datos personales, con el respaldo en la propia pantalla y «Acerca de y licencias».
- Pronunciación con la voz local del sistema en la ficha y como herramienta Audio del lienzo. Las voces de red no se usan (HU-18, ADR-0029).
- «Agregar a mi estudio» en la ficha (Tabla 7, ADR-0032).
- Confirmación al salir de la sesión, que dice cuántas palabras faltan (pedido n.º 12).
- Evaluación heurística del primer uso y de la sesión, con el guion de la prueba con tres personas (`docs/usabilidad/evaluacion-heuristica.md`).
- Evidencia de instalabilidad de la PWA (`docs/mediciones/hu-06-instalacion.md`) y una E2E que publica una versión nueva a media sesión (ADR-0030).

### Cambiado
- Los ritmos son 5, 10 y 15 palabras nuevas por día (propuesta n.º 9, ADR-0028).
- Las palabras nuevas salen primero del nivel elegido, como de un mazo; los repasos de todos los niveles se mezclan.
- El nivel de ayuda fija la etapa con la que empiezan las palabras nuevas, y la palabra se presenta en su primer turno, empiece donde empiece.
- La búsqueda acepta la ü como `v` o `u:`, busca el español por inicio de palabra y, con una consulta, ordena los resultados por relevancia en una sola lista (ADR-0032).
- «Palabras» en lugar de «caracteres» donde la app cuenta palabras (evaluación heurística A-01).
- En el lienzo en blanco de una palabra nueva, la consigna ya no muestra el carácter (pedido del autor).
- «Ver trazos» despinta todos los caracteres de la palabra y después los dibuja de izquierda a derecha (pedido del autor).

### Quitado
- El ajuste de mano dominante, que no tenía ningún efecto (ADR-0028).
- La pantalla de respaldo aparte: ahora está en Cuenta.

## Sprint 4 (etiqueta `sprint-4`), 2026-11-30

### Agregado
- Calificación en tres niveles: «difícil» con uno o dos errores en un carácter o con una pista, «otra vez» con tres errores en un carácter o con el diccionario (ADR-0023). El respaldo pasa al formato 2 y sigue leyendo el 1.
- Botón Pista, que marca el siguiente trazo, y botón Diccionario, que abre la ficha en un diálogo sobre el ejercicio. En la etapa evaluada pide confirmación (ADR-0025).
- Mensaje al terminar cada carácter con su calificación, y cierre de la palabra con el próximo repaso y «Continuar» (HU-04, RF-05).
- Etiqueta «Aprendizaje» o «Repaso» en la barra superior de la sesión.
- Inicio con el diseño de Penpot: tarjeta «Hoy» y, sin nada pendiente, «Todo al día» con la fecha del siguiente repaso y «Aprender caracteres nuevos» (HU-03).
- Resumen con el diseño de Penpot: repasadas, aciertos a la primera, nuevas y las palabras nuevas de hoy (HU-07).
- Política de seguridad de contenido sin terceros (RNF-11, ADR-0027).
- E2E con historial de varios días (Tabla 15, criterio 3), recorrido completo sin red, criterios de instalación de la PWA y nueve tamaños de pantalla en 13 pantallas.

### Cambiado
- La sesión intercala las etapas: tras la guía o el contorno, la palabra vuelve tres turnos más atrás (ADR-0024). La barra superior cuenta ejercicios.
- El ritmo fija las palabras nuevas por día local, no por sesión (ADR-0026).
- Ver trazos solo aparece en la guía y el contorno. Las animaciones de las palabras de varios caracteres van una por una.
- En el diccionario solo se desplaza la lista.
- Los repasos se escriben siempre en blanco, sin contorno, también cuando vuelven por «otra vez» (§3.4; revisión del ADR-0018).
- El servidor de desarrollo admite los estilos en línea de Vite; la compilación conserva la política estricta (ADR-0027).
- Las E2E corren en paralelo, un worker por núcleo, y la medición de latencia se corre a pedido (`npm run medir:latencia`): 6,6 → 2,9 min.

### Quitado
- Los botones Deshacer y Pinyin del lienzo (ADR-0025).
- La nota del diccionario y el enlace «Ver el diccionario» de Inicio.

## Sprint 3 (etiqueta `sprint-3`), 2026-11-30

### Agregado
- Los cuatro temas de Penpot (Calma, Calma oscuro, Pop y Té) generados desde su exportación con `npm run design:tokens`. Una prueba exige que el CSS coincida y que el contraste sea AA (RF-17).
- Fuentes de Penpot servidas desde la app, recortadas y con su licencia OFL (ADR-0020).
- Componentes de Penpot como funciones del DOM y 25 íconos (ADR-0020, sustituye al ADR-0012).
- Presentación de cada palabra nueva antes de la guía, con el orden de trazos en miniaturas e indicador de pasos (ADR-0021).
- Herramientas bajo el lienzo: Deshacer, Ver trazos y Pinyin. Ver trazos en la etapa evaluada cuenta como pista (ADR-0021).
- Diccionario con el estado de cada palabra y filtros por nivel y estado (HU-01).
- Ficha con orden de trazos, próximo repaso y palabras que comparten el carácter (HU-10).
- Mensajes en una sola región fija abajo al centro: los avisos son ámbar con ícono y no caducan; las confirmaciones se retiran a los 6 s (ADR-0022).

### Cambiado
- Las tipografías escalan con el tamaño de texto elegido (RF-13).
- En el repaso, la etapa de contorno se rotula «Contorno»; solo el lienzo en blanco se rotula «De memoria».

## Sprint 2 (etiqueta `sprint-2`), 2026-11-30

### Agregado
- Contenido de HSK 2 (147 palabras) y HSK 3 (298 palabras) con el mismo proceso de datos que HSK 1 (RF-15, ADR-0019). Las glosas en español son un borrador pendiente de revisión.
- Lista de referencia de cada nivel (complete-hsk-vocabulary, fijada por commit y SHA-256). La generación falla si falta o sobra una palabra.
- Sesiones guardadas, con inicio, fin, palabras nuevas y repasadas (Tabla 9).
- Etapa de ayuda de cada tarjeta, derivada de sus repasos (ADR-0018).
- Ajustes con fecha por campo y fusión por campo (§4.4).

### Cambiado
- El repaso y la tarjeta se guardan en una sola transacción, y la tarjeta se recalcula solo con los repasos de su palabra (HU-05, RNF-06).
- Esquema de IndexedDB v2, con migración desde v1 sin pérdida de datos.
- El identificador del dispositivo y la fecha del último respaldo pasan de `localStorage` a IndexedDB.
- Al importar un respaldo, los ajustes se fusionan campo por campo y solo se recalculan las palabras importadas.
- El diccionario agrupa por nivel y lección (`groupByLesson`, en el dominio).
- Versión del contenido: 1.1.0.

## Sprint 1 · núcleo, integración continua y latencia del trazo (etiqueta `sprint-1`) - 2026-11-30

### Agregado
- **Vencimiento por día local** (RF-02, ADR-0017). Una tarjeta en repaso se presenta durante todo el día en que vence; los pasos de aprendizaje respetan la hora exacta. El reloj aporta la zona horaria (`Clock.utcOffsetMinutes`).
- `src/domain/calendar.ts`: día local, fin del día y suma de días de calendario. Tiene pruebas de zona horaria y de cambio de horario (Tabla 14).
- `src/domain/word-outcome.ts`: las palabras de varios caracteres se califican al terminar el último (nota de la Figura 3).
- **Marca de rendimiento** `memozi:resultado-trazo` en el lienzo. La medición de HU-14 queda documentada en `docs/mediciones/`.
- **Documentación del proceso:** matriz de trazabilidad (`docs/trazabilidad.md`), proceso guiado por la especificación (`docs/proceso-spec-driven.md`), ADR-0017 y el informe del sprint (`docs/sprints/sprint-1.md`).
- **CI:** falla si el paquete de contenido regenerado difiere del versionado (HU-15).

### Cambiado
- **Regla de dependencias** (ADR-0003, Figura 6). Ahora cubre todas las capas, no solo el núcleo. El lienzo de Hanzi Writer pasó a `src/ui/escritura/`, y los trazos llegan por el puerto `StrokeSource` desde `src/adapters/content/`.
- **Avances:** «por repasar» usa la misma regla que la cola, y la actividad de 30 días sigue el calendario local.
- **Prueba de latencia:** ahora mide desde el `pointerup` hasta el fotograma del resultado, también con la CPU frenada ×4 y ×6.
- **ADR-0002:** pasa a aceptado, con la condición de medir en el teléfono de referencia.

## Borrador (etiqueta `borrador-haiku`) - 2026-11-27

### Agregado
- Núcleo: calificación derivada del trazo (Tabla 6), cola de sesión (HU-03), sesión con «otra vez» al final de la cola (HU-04, HU-07), fusión de repasos por identificador (ADR-0004, ADR-0007), avances (HU-09), búsqueda (HU-10) y respaldo con validación (HU-12).
- Planificador FSRS-6 detrás de un puerto (ADR-0003, ADR-0010).
- Progreso en IndexedDB que persiste entre aperturas (HU-05, RNF-06).
- Paquete HSK 1 generado y verificado desde Make Me a Hanzi y CC-CEDICT: 150 palabras, 15 lecciones, 178 caracteres (HU-15, ADR-0013).
- Interfaz en español: bienvenida con práctica guiada (HU-08), inicio, sesión con tres etapas en palabras nuevas, resumen, diccionario, ficha, avances, ajustes y respaldo.
- PWA instalable con todo el contenido precacheado para funcionar sin conexión (HU-06, ADR-0014).
- Pruebas: Vitest (unitarias, integración y de arquitectura) con cobertura del núcleo de 90 % o más, y Playwright en Chromium, Firefox y Android emulado.
- Integración continua: tipos, lint, pruebas, licencias y extremo a extremo (`npm run ci`, `.github/workflows/ci.yml`).
- Dieciséis decisiones de arquitectura documentadas en `docs/adr/` (ADR-0001 a ADR-0016).

### Pendiente
- Diseño visual desde Penpot (la interfaz es provisional, ADR-0012).
- Medición de la latencia del trazo en un teléfono físico (HU-14, ADR-0002).
- APK con Capacitor (HU-13), sitio de descarga (HU-17), HSK 2 y 3 (RF-15), pronunciación (HU-18).
