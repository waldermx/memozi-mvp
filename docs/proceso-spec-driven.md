# Proceso de desarrollo guiado por la especificación

Este documento describe cómo se construyó MemoZi a partir de su especificación, qué hizo un asistente de IA, qué decidió o revisó el autor y qué controles impiden que el código se aleje del documento. Sirve de evidencia para los apartados 3.2 (metodología) y 3.3 (herramientas) de la tesis. Las cifras se actualizan al cerrar cada sprint.

## 1. Fuentes de verdad

| Fuente | Qué fija | Dónde |
|---|---|---|
| Especificación | Requisitos (Tablas 1 y 2), backlog y criterios (Tabla 3), definición de terminado (Tabla 4), sprints (Tabla 5), flujos (Figuras 1 a 3, Tabla 7), datos (Tabla 9), decisiones (Tabla 12), pruebas (Tablas 14 y 15) | «Diseño de la app - bosquejo (2026-11-27).docx», en el vault de la tesis |
| Diseño visual | Tokens `mz-*`, cuatro temas (Calma, Calma oscuro, Pop y Té), componentes y pantallas de teléfono, tableta y escritorio | Archivo de Penpot del proyecto |
| Guía de estilo | Reglas de color (ámbar para el error y nunca rojo), 48 px, tipografías, movimiento | [`design/GUIA-DE-ESTILO.md`](../design/GUIA-DE-ESTILO.md), copia del repositorio anterior (H-27) |

**Regla de precedencia.** Si el código y la especificación no coinciden, se corrige el código. Si la especificación tiene un error o un hueco, no se corrige en silencio: se registra en un ADR y en la sección 6 de este documento, para que el autor decida si cambia el documento.

## 2. Ciclo de trabajo

Cada sprint de la Tabla 5 sigue los mismos pasos:

1. **Rama.** Se crea `sprint-N-<tema>` desde `main`.
2. **Auditoría.** Las historias del sprint se comparan con sus criterios de aceptación y con la definición de terminado. Cada hueco se anota con su fuente (por ejemplo, «Tabla 14: faltan casos de cambio de día»).
3. **Prueba en rojo.** El criterio se escribe primero como prueba. Su `describe` o `it` cita la clave de la especificación (HU, RF, RNF, tabla o figura). La prueba se registra en un commit `test(...)` que compila pero falla. Si la prueba necesita una función nueva, se agrega su firma como esqueleto para que el commit compile.
4. **Verde.** El commit siguiente (`feat`, `fix` o `refactor`) pone la prueba en verde sin romper las demás.
5. **Refactorización.** Solo con todas las pruebas en verde.
6. **Comentarios en los puntos de decisión.** Usan un formato fijo y van seguidos de una frase de porqué. Por ejemplo:
   - `// Espec. RF-02 y ADR-0017: …`
   - `// Tabla 6: …`
   - `// HU-14 y RNF-02: …`
7. **Trazabilidad.** `docs/trazabilidad.md` relaciona cada requisito con su código, sus pruebas, sus commits y su estado.
8. **Cierre.** Se escribe `docs/sprints/sprint-N.md` con el objetivo, las historias, la verificación de cada criterio, el incremento, las desviaciones y la retrospectiva. Después se hace el merge a `main` con `--no-ff`, se pone la etiqueta `sprint-N` y se agrega la entrada en `CHANGELOG.md`.

Los commits siguen Conventional Commits en español, son pequeños y compilan. No llevan líneas de coautoría ni menciones de IA, por regla del autor para el repositorio; el uso de IA se documenta aquí y no en el historial.

## 3. Reparto del trabajo

| Actividad | Asistente de IA | Autor |
|---|---|---|
| Especificación, prioridades MoSCoW y criterios de aceptación | — | Los escribió (docx del 2026-11-27) |
| Diseño visual en Penpot | Lo leyó por la API de Penpot: tokens, componentes y capturas de las pantallas. En el sprint 5 escribió en él por primera vez: creó los conjuntos de tokens «Pop oscuro» y «Té oscuro», con colores derivados con el criterio de Calma oscuro y validados por contraste (ADR-0028) | Lo diseñó. Revisa los dos conjuntos nuevos (propuesta n.º 17) |
| Primer borrador del código (etiqueta `borrador-haiku`) | Lo generó una sesión anterior con un modelo más pequeño (Claude Haiku) | Fijó las reglas y lo encargó |
| Auditoría frente a la especificación | Comparó el código con cada tabla y figura y listó los huecos con su fuente | Fijó el alcance: Must, Should, los Could que trae el diseño, y Won't fuera |
| Pruebas, código, ADR y documentos de sprint | Los escribió Claude en Claude Code: Opus 5.5 en los sprints 1 a 3 y Sonnet 5.5 en los sprints 4 a 6 | Revisa el incremento de cada sprint (ver sección 5) |
| Mensajes como *toast* y rótulo «Contorno» (sprint 3, `a013f40` y `58a8716`) | Durante una pausa por falta de créditos, los hizo opencode con un modelo más barato (DeepSeek V4.1 Flash, por OpenRouter; unos 0,05 USD) a partir del traspaso del sprint (`docs/sprints/sprint-3-traspaso.md` en `dffebac`; se borró al cerrar). Claude los revisó después y corrigió lo que se apartaba de HU-02 y de WCAG 2.2.1 (`871421b` / `f012af7`) | Pidió el cambio y autorizó probar el modelo barato |
| Glosas en español de HSK 2 y 3 | Las redactó a partir de CC-CEDICT como borrador; la fuente de cada definición lo declara (ADR-0019). El pinyin y los trazos los valida el generador | Revisa las glosas y, al aprobarlas, cambia la fuente |
| Decisiones que la especificación no cubre | Las propone en un ADR con contexto y alternativas. Al planear los sprints 4 y 5 preguntó antes de escribir código las que eran del autor (sprint 5: ritmos, temas, punto de partida, ajustes y evaluación heurística) | Las acepta, las cambia o modifica la especificación |
| Evaluación heurística (sprint 5) | Hizo una pasada como un evaluador, declarada como de un asistente de IA, y preparó el protocolo y el guion de la prueba con personas (`docs/usabilidad/evaluacion-heuristica.md`) | Hace la segunda pasada y la prueba con tres personas |
| Cambios a la especificación | Solo los propone (sección 6) | Decide si se incorporan al documento |
| Push, repositorios remotos y publicación | No los hace sin preguntar. Desde el sprint 6, el clasificador de permisos de Claude Code le bloquea el push al repositorio público | Los autoriza y, desde el sprint 6, hace el push |

## 4. Controles

| Control | Qué detecta | Dónde corre |
|---|---|---|
| Tipos estrictos (`strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`) | Errores de tipos y accesos sin comprobar | `npm run ci`, CI |
| ESLint `strictTypeChecked` | Estilo y errores frecuentes | `npm run ci`, CI |
| Prueba de la regla de dependencias (`tests/architecture`) | Que el dominio importe algo de fuera, o que la interfaz importe un adaptador de salida (Figura 6, ADR-0003) | Vitest, CI |
| Cobertura del núcleo ≥ 90 % (`vitest.config.ts`) | Lógica del dominio o de la aplicación sin pruebas (RNF-07) | `npm run ci`, CI |
| Revisión de licencias | Dependencias incompatibles con AGPLv3 (RNF-09) | `npm run licencias`, CI |
| Paquete de contenido reproducible | Que el contenido versionado no salga igual de las fuentes fijadas (HU-15) | CI (`git diff --exit-code -- public/content`) |
| E2E sin red y con registro de peticiones | Funciones que necesitan red (RNF-01) o peticiones a terceros (RNF-05) | Playwright, CI |
| Prueba de cadenas | Textos fuera del archivo de traducción (RNF-10) | Vitest, CI |
| Matriz de trazabilidad | Un Must o un Should sin implementación ni prueba | Revisión al cerrar cada sprint |
| Definición de terminado (Tabla 4) | Incrementos incompletos | Lista en cada `docs/sprints/sprint-N.md` |

## 5. Registro por sprint

| Sprint | Rama | Commits | Pruebas (unitarias e integración) | Cobertura de líneas del núcleo | E2E | Revisión del autor |
|---|---|---|---|---|---|---|
| Borrador | `main` hasta `borrador-haiku` | 45 | 80 | 97,6 % | 27/27 | — |
| 1 | `sprint-1-nucleo` | 17 (5 pares rojo y verde) | 99 | 97,9 % | 46/46 y 2 omitidas | Pendiente |
| 2 | `sprint-2-contenido-progreso` | 15 (6 pares rojo y verde) | 144 | 98,0 % (ramas 92,2 %) | 49/49 y 2 omitidas | Pendiente |
| 3 | `sprint-3-escritura` | 18 (8 pares rojo y verde) | 254 | 98,25 % (ramas 93,5 %) | 82/82 y 2 omitidas | Hecha: 11 pedidos (`docs/pendientes.md`) y ADR-0023 |
| 4 | `sprint-4-sesion` | 29 (11 pares rojo y verde) | 312 | 98,5 % (ramas 93,8 %) | 95/95 y 19 omitidas (2,9 min; HU-14 a pedido) | Pendiente |
| 5 | `sprint-5-primer-uso` | 25 (11 pares rojo y verde) | 398 | 97,8 % (ramas 94,2 %) | 184/185 (1 inestable en Firefox) y 37 omitidas (4,5 min) | Pendiente: pasada heurística, prueba con tres personas y propuestas n.º 16 a 24 |
| 6 | `sprint-6-listo-para-otros` | 46 (11 pares rojo y verde) | 431 | 98,2 % (ramas 94,6 %) | 239/239 y 37 omitidas (5,6 min, primera CI verde en GitHub) | Pendiente: ADR-0033 y 0035 propuestos, y propuestas n.º 25 a 30 |
| 7 | `sprint-7-contenido` | 74 | 539 | 97,66 % (ramas 94,73 %) | 316/316 y 38 omitidas (14,4 min, PC de casa) | Hecha: revisiones del 2026-12-03 y del 2026-12-04 |
| 8 | `sprint-8-calidad` | 19 (5 pares rojo y verde) | 629 | 97,88 % (ramas 94,76 %) | 322/322 y 38 omitidas (15,0 min, PC de casa) | Pendiente: ADR-0052 y los 14 ADR devueltos a «Propuesta» |

### Cómputo
Las corridas largas (E2E en tres navegadores y mediciones de latencia) se hacen en una PC de escritorio de casa (i5-6500), a la que se copia el árbol con `rsync`; no es un remoto de git. La laptop de desarrollo (Celeron N4500) tarda unas cinco veces más. Las cifras de cada sprint indican en qué equipo se obtuvieron. Desde el sprint 4 las E2E corren con un worker por núcleo, y la medición de latencia (HU-14) se corre a pedido con `npm run medir:latencia`.

## 6. Cambios propuestos a la especificación

Son huecos o contradicciones del documento encontrados al implementarlo. Ninguno se corrigió en silencio: el código sigue una interpretación explícita, registrada en el ADR que se indica, hasta que el autor decida.

| # | Dónde | Problema | Propuesta | Interpretación vigente |
|---|---|---|---|---|
| 1 | RF-02; Tabla 14 | No define cuándo empieza «cada día» ni cómo se tratan la zona horaria y los pasos de aprendizaje de minutos | Añadir: «Una tarjeta en repaso vence durante todo su día local; los pasos de aprendizaje respetan la hora exacta» | ADR-0017 |
| 2 | RNF-02 y Tabla 13 | «Resultado del trazo» puede leerse como el momento en que la librería decide o como el momento en que el resultado se ve. Con la CPU frenada, la diferencia supera los 50 ms | Definirlo como el tiempo del fin del trazo (`pointerup`) al siguiente fotograma con el resultado | `docs/mediciones/hu-14-latencia-del-trazo.md` mide ambos y usa el fotograma para el umbral |
| 3 | RNF-02 frente a la Tabla 14 | El RNF-02 sitúa la medición en los sprints 1 y 6, y la Tabla 14 pone la prueba en el dispositivo físico en los sprints 1, 4 y 6 | Unificar en «sprints 1, 4 y 6» | Se mide en el sprint 1 con aproximación sintética y en el teléfono cuando esté disponible |
| 4 | Tabla 4, Código | Exige que el cambio entre por una solicitud de cambios, pero el repositorio todavía no tenía remoto | Admitir, mientras no haya remoto, el merge local con `--no-ff` precedido de `npm run ci` y de las E2E en verde | Merge local con `--no-ff` y etiqueta por sprint. Desde el sprint 6 hay remoto público (`github.com/waldermx/memozi-mvp`) y la CI corre en GitHub en cada push |
| 5 | HU-02 frente a Penpot | La especificación muestra la pista después de tres errores; la pantalla de Penpot se titula «Repaso · pista tras dos errores» | Corregir el nombre de la pantalla en Penpot | Tres errores (manda la especificación) |
| 6 | Tabla 9, Tarjeta | Menciona la «etapa de ayuda», pero no define sus valores ni cómo se recalcula; la Tabla 6 no dice con qué ayuda se repite una palabra nueva que falló | Añadir: «Sin repasos, guía; con repasos pero sin ningún “bien”, contorno; con al menos un “bien”, lienzo en blanco» | ADR-0018 |
| 7 | RF-01, HU-01 | Piden agrupar «por lección», pero no dicen con qué criterio. La lista oficial está en orden alfabético por pinyin | Que el autor defina las lecciones (por tema, por frecuencia o por complejidad de trazo) | **Decidida por el autor el 2026-12-01: por tema, como los libros de HSK.** Falta definir los temas y repartir las palabras (ADR-0011); el código sigue con bloques de 10 en el orden de la lista |
| 8 | RF-15 | Dice «HSK 2 y 3», pero no aclara si las palabras que se repiten entre niveles cuentan una vez | Precisar «las palabras de HSK 2 y 3 que no estén en un nivel inferior» | Listas exclusivas: 147 y 298 palabras (ADR-0019) |
| 9 | Figura 2, Penpot | El texto ofrece tres puntos de partida y la figura, dos; Penpot pregunta HSK 1, 2 o 3. Los ritmos son 5, 10 y 20 en el ADR-0011 y 5, 10 y 15 en Penpot. Penpot tiene cuatro temas, pero las preguntas de la Figura 2 admiten como máximo tres opciones | Figura 2: «Nivel inicial: HSK 1 · HSK 2 · HSK 3» (el nivel del que salen las palabras nuevas, como un mazo; los repasos de todos los niveles se mezclan) y «Meta diaria: 5 · 10 · 15». Agregar el paso «Elegir tema y modo» (tres opciones cada uno) y la opción de importar un respaldo en la bienvenida | **Resuelta en el sprint 5 por el autor** (ADR-0028): ritmos 5, 10 y 15; nivel como mazo (revierte el I-2); tema × modo |
| 10 | HU-02; Tabla 6 | La Tabla 6 califica «otra vez» si hubo «un error o una pista», pero no dice si ver la animación del orden es una pista ni qué hace Deshacer con los errores. Penpot agrega las herramientas Deshacer y Ver trazos | Añadir a HU-02: «En la etapa evaluada, ver la animación cuenta como pista. Deshacer retrocede un trazo y no borra los errores» | ADR-0021 |
| 11 | HU-02, Penpot | Penpot solo tiene el «Aviso y banner» en línea, que desplaza el lienzo al aparecer. No hay componente para mensajes pasajeros | Agregar a Penpot un componente de mensaje fijo abajo al centro, en dos tonos (aviso ámbar con ícono y confirmación neutra) | ADR-0022 |
| 12 | HU-02; Penpot; ADR-0021 | Al revisar el sprint 3, el autor pidió quitar Ver trazos cuando no hay carácter dibujado, quitar Deshacer y Pinyin, y agregar un botón de pista y otro de diccionario. HU-02 dice «Se puede ver la animación del orden de los trazos» sin distinguir la etapa. Penpot no tiene componente de diálogo | Cambiar HU-02 a: «En la guía y el contorno se puede ver la animación del orden. Desde el contorno, un botón de pista muestra el siguiente trazo. El diccionario se abre desde la sesión; en la etapa evaluada pide confirmación». Actualizar las herramientas del lienzo en Penpot (Ver trazos, Pista, Diccionario y Audio) y agregar un componente de diálogo | ADR-0025 (sprint 4). Al aceptarlo, el autor agregó: «En el contorno, ver la animación pide confirmación y la etapa se repite más adelante; en la guía, la primera vez, no tiene costo» (regla 7 y pedido n.º 28, sprint 6) |
| 13 | Tabla 6, Figura 3, §3.4, HU-04, Tabla 12 (ADR-05), Tabla 17; en la tesis: §3.10.2, Figura 15, Tabla 8, Anexo B (HU-04) y Anexo C (ADR-05) | Todos dicen que solo se usan «otra vez» y «bien», y que un error o una pista dan «otra vez» | Según la revisión del ADR-0023: sin pistas, 0–1 errores por palabra → «excelente» y 2 → «bien»; 3 o más o pista → «difícil»; 5 en un carácter, diccionario o «No me lo sé» → «otra vez». Rehacer la Figura 3 (Figura 15 de la tesis) | ADR-0023 (aceptado por el autor; revisión 2026-12-02). Implementación pendiente de verificación |
| 14 | Figura 3 y §3.4; ADR-0018 | La figura recorre las tres etapas de una palabra nueva seguidas, y una palabra fallada vuelve con contorno y lienzo seguidos. El estudiante escribe el mismo carácter tres o cuatro veces sin pausa | Intercalar: cada etapa es un turno de la cola y la palabra vuelve tres turnos más atrás; «otra vez» la manda al final, como dice la Tabla 6. Solo se repite seguido si no queda otra palabra. Rehacer la Figura 3 con la cola intercalada | ADR-0024 (sprint 4). El autor eligió la distancia de 3 turnos |
| 15 | HU-03, §3.4, RF-13; ADR-0011 | «Hasta el límite del ritmo elegido» no dice si el límite es por sesión o por día; por sesión, el estudiante puede abrir sesiones sin tope | Precisar HU-03 y el §3.4: «palabras nuevas hasta el límite diario del ritmo elegido; el estudiante puede pedir otro bloque cuando no queda nada pendiente» (Penpot, «Inicio · todo al día») | ADR-0026 (decisión del autor, sprint 4) |
| 16 | RF-13, HU-11, Tabla 7 (Ajustes), Tabla 9 (Ajustes) | Piden la mano dominante, que no tiene ningún efecto definido. Penpot la quita y agrega el nivel de ayuda, el audio, reducir movimiento y recordatorios. Los recordatorios son notificaciones (RF-20, Won't) | RF-13 y HU-11: «ajustar el ritmo, el nivel de las palabras nuevas, el tema y el modo, el tamaño del texto, el audio y reducir movimiento; restablecer». Quitar la mano dominante. Sin el «nivel de ayuda» de Penpot, que el autor quitó al revisar el ADR-0028 (sprint 6): hay que quitarlo también de la pantalla de Penpot. Tabla 9: los mismos campos, cada uno con su fecha | ADR-0028 (prioridad a Penpot, decisión del autor) |
| 17 | Penpot, tokens | Penpot tenía modo oscuro solo para Calma, pero su pantalla de Ajustes ofrece el modo para los tres temas | El autor revisa los conjuntos «Pop oscuro» y «Té oscuro» que creó el asistente en el archivo de Penpot, y las capturas de Ajustes y Bienvenida 3 con el modo | ADR-0028. Contraste AA probado en `design-tokens.test.ts` |
| 18 | HU-09, §3.5; Penpot «Avances» | La especificación no define la racha. Penpot agrega una previsión de repasos a 7 días y los aciertos por semana, y dibuja 28 días de actividad, no 30 | HU-09: «la racha cuenta los días locales seguidos con repasos; si hoy todavía no hay, no se corta». Agregar la previsión y los aciertos por semana («bien» entre los repasos). Mantener 30 días | ADR-0031 |
| 19 | HU-10, Tabla 7 | No dice cómo se escribe la ü, si el español se busca como subcadena ni en qué orden van los resultados. «Agregar a su estudio» no se define | HU-10: «la búsqueda acepta la ü como v o u:, el español por inicio de palabra, y ordena lo exacto primero». Tabla 7: «agregar a mi estudio pone la palabra al frente de las nuevas, dentro del cupo diario» | ADR-0032 |
| 20 | Penpot «Avances», «Inicio», «Bienvenida 2 de 3» | Dicen «caracteres aprendidos» y «caracteres nuevos», pero las cifras son palabras (爸爸 es una palabra con dos caracteres). Penpot no tiene la práctica guiada ni la sugerencia de instalar de la Figura 2 | Decir «palabras» en los tres rótulos. Agregar a Penpot la pantalla de instalación y la práctica con 一 dentro del primer uso | Evaluación heurística A-01; la app ya dice «palabras» |
| 21 | RNF-08 | «PWA en Chrome y Firefox», pero Firefox de escritorio no instala PWAs desde el manifiesto | «Instalable en Chrome (Android y computadora) y en Firefox para Android. En Firefox de escritorio funciona como sitio, sin conexión» (la tesis ya se corrigió así) | Pedido n.º 14; `docs/mediciones/hu-06-instalacion.md` |
| 22 | HU-18, RF-16 | «Si el dispositivo tiene una voz en chino» no distingue las voces locales de las de red, que mandan el texto a un tercero (RNF-05) | HU-18: «si el dispositivo tiene una voz local en chino mandarín» | ADR-0029 |
| 23 | §3.4, Tabla 9 (salir a media sesión) | Salir a media sesión no pedía confirmación | §3.4: «al salir a media sesión se pide confirmación y se dice cuántas palabras faltan» | Pedido n.º 12 del autor |
| 24 | HU-02, Figura 3; Penpot «Aprendizaje 4 · en blanco» y «Ver trazos» | En el lienzo en blanco de una palabra nueva, Penpot muestra el carácter junto a la definición, y el estudiante lo copia en lugar de escribirlo de memoria. En las palabras de varios caracteres, «Ver trazos» despintaba un carácter a la vez mientras el otro seguía pintado | HU-02: «En el lienzo en blanco, la consigna muestra solo el pinyin y el significado». Agregar: «Ver trazos despinta todos los caracteres de la palabra y los dibuja de izquierda a derecha». Quitar el carácter de la pantalla de Penpot | Pedidos del autor al cerrar el sprint 5 |
| 25 | Tabla 7 (Exportar respaldo) | «Aviso tras 14 días sin respaldo» no dice desde cuándo se cuenta ni dónde aparece. Contado desde el último respaldo, avisaba el primer día a quien nunca había exportado | «Aviso en Inicio y en Cuenta cuando el repaso más antiguo que no está en ningún respaldo tiene más de 14 días» | `backupReminderDue` (sprint 6) |
| 26 | Tabla 7 (Exportar respaldo), HU-13 | «Guardarlo o compartirlo» supone descargas, y el APK no las tiene. El menú de compartir no dejaba el archivo en un sitio que «Importar» encontrara | «En la PWA, el archivo se descarga; en el APK, se guarda con el selector de documentos de Android y se importa con el mismo selector» | ADR-0033 (pedido n.º 34) |
| 27 | §3.4, Tabla 9 (Tarjeta) | Solo el lienzo en blanco escribe la tarjeta, así que salir a media palabra perdía lo avanzado en la guía y el contorno | Tabla 9: agregar «etapa alcanzada por cada palabra nueva, aparte de los repasos de FSRS» | ADR-0034 (pedido n.º 29) |
| 28 | RNF-02, Tabla 14 | Piden un «teléfono de gama baja de referencia» sin nombrar ninguno; el teléfono disponible es de gama media alta | Nombrar el teléfono de referencia (por ejemplo, 3 o 4 GB de RAM y un procesador de entrada) o aceptar la medición con la CPU frenada ×4 y ×6 como aproximación | Medición en el POCO X7 Pro con la CPU frenada, declarada como desviación (sprint 6) |
| 29 | Penpot «Diccionario», «Aprendizaje 2 a 4» y «Barra de navegación» | La rejilla tenía celdas anchas para las palabras largas, la consigna no admitía palabras de 3 o 4 caracteres y la etiqueta activa cruzaba la píldora con el texto grande | Actualizar Penpot: rejilla regular, consigna en una línea que crece con la letra y píldora solo alrededor del icono | Pedidos n.º 25, 26 y 31 (sprint 6) |
| 30 | RF-16, HU-18, HU-13 | La voz del sistema no existe dentro del WebView del APK, así que el APK no tiene pronunciación | RF-16: «pronunciación con grabaciones empaquetadas por nivel; la voz del sistema solo como respaldo en la PWA» | Pedido n.º 32: audio-cmn en el sprint 7 |
| 31 | Penpot «Cuenta» | La tarjeta «Plan» anuncia «Gratis» y «Pro · próximamente», pero no hay plan de pago ni fecha | Quitar la tarjeta de Penpot o marcarla como trabajo futuro | ADR-0053 (decisión del autor, 2026-12-05): la Cuenta ya no la muestra |
