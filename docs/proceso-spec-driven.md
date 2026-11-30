# Proceso de desarrollo guiado por la especificación

Este documento describe cómo se construyó MemoZi a partir de su especificación, qué hizo un asistente de IA, qué decidió o revisó el autor y qué controles impiden que el código se aleje del documento. Sirve de evidencia para los apartados 3.2 (metodología) y 3.3 (herramientas) de la tesis. Las cifras se actualizan al cerrar cada sprint.

## 1. Fuentes de verdad

| Fuente | Qué fija | Dónde |
|---|---|---|
| Especificación | Requisitos (Tablas 1 y 2), backlog y criterios (Tabla 3), definición de terminado (Tabla 4), sprints (Tabla 5), flujos (Figuras 1 a 3, Tabla 7), datos (Tabla 9), decisiones (Tabla 12), pruebas (Tablas 14 y 15) | «Diseño de la app - bosquejo (2026-11-27).docx», en el vault de la tesis |
| Diseño visual | Tokens `mz-*`, cuatro temas (Calma, Calma oscuro, Pop y Té), componentes y pantallas de teléfono, tableta y escritorio | Archivo de Penpot del proyecto |
| Guía de estilo | Reglas de color (ámbar para el error y nunca rojo), 48 px, tipografías, movimiento | `~/Desarrollo/memozi/design/temas/GUIA-DE-ESTILO.md` (solo lectura) |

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
| Diseño visual en Penpot | Lo leyó por la API de Penpot: tokens, componentes y capturas de las pantallas | Lo diseñó |
| Primer borrador del código (etiqueta `borrador-haiku`) | Lo generó una sesión anterior con un modelo más pequeño (Claude Haiku) | Fijó las reglas y lo encargó |
| Auditoría frente a la especificación | Comparó el código con cada tabla y figura y listó los huecos con su fuente | Fijó el alcance: Must, Should, los Could que trae el diseño, y Won't fuera |
| Pruebas, código, ADR y documentos de sprint | Los escribió Claude en Claude Code: Opus 5.5 en los sprints 1 a 3 y Sonnet 5.5 en el sprint 4 | Revisa el incremento de cada sprint (ver sección 5) |
| Mensajes como *toast* y rótulo «Contorno» (sprint 3, `a013f40` y `58a8716`) | Durante una pausa por falta de créditos, los hizo opencode con un modelo más barato (DeepSeek V4.1 Flash, por OpenRouter; unos 0,05 USD) a partir del traspaso del sprint (`docs/sprints/sprint-3-traspaso.md` en `dffebac`; se borró al cerrar). Claude los revisó después y corrigió lo que se apartaba de HU-02 y de WCAG 2.2.1 (`871421b` / `f012af7`) | Pidió el cambio y autorizó probar el modelo barato |
| Glosas en español de HSK 2 y 3 | Las redactó a partir de CC-CEDICT como borrador; la fuente de cada definición lo declara (ADR-0019). El pinyin y los trazos los valida el generador | Revisa las glosas y, al aprobarlas, cambia la fuente |
| Decisiones que la especificación no cubre | Las propone en un ADR con contexto y alternativas. Al planear el sprint 4 preguntó antes de escribir código las que eran del autor (distancia del intercalado, «Continuar», cupo diario y dónde explicar la regla del diccionario) | Las acepta, las cambia o modifica la especificación |
| Cambios a la especificación | Solo los propone (sección 6) | Decide si se incorporan al documento |
| Push, repositorios remotos y publicación | No los hace sin preguntar | Los autoriza |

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

### Cómputo
Las corridas largas (E2E en tres navegadores y mediciones de latencia) se hacen en una PC de escritorio de casa (i5-6500), a la que se copia el árbol con `rsync`; no es un remoto de git. La laptop de desarrollo (Celeron N4500) tarda unas cinco veces más. Las cifras de cada sprint indican en qué equipo se obtuvieron. Desde el sprint 4 las E2E corren con un worker por núcleo, y la medición de latencia (HU-14) se corre a pedido con `npm run medir:latencia`.

## 6. Cambios propuestos a la especificación

Son huecos o contradicciones del documento encontrados al implementarlo. Ninguno se corrigió en silencio: el código sigue una interpretación explícita, registrada en el ADR que se indica, hasta que el autor decida.

| # | Dónde | Problema | Propuesta | Interpretación vigente |
|---|---|---|---|---|
| 1 | RF-02; Tabla 14 | No define cuándo empieza «cada día» ni cómo se tratan la zona horaria y los pasos de aprendizaje de minutos | Añadir: «Una tarjeta en repaso vence durante todo su día local; los pasos de aprendizaje respetan la hora exacta» | ADR-0017 |
| 2 | RNF-02 y Tabla 13 | «Resultado del trazo» puede leerse como el momento en que la librería decide o como el momento en que el resultado se ve. Con la CPU frenada, la diferencia supera los 50 ms | Definirlo como el tiempo del fin del trazo (`pointerup`) al siguiente fotograma con el resultado | `docs/mediciones/hu-14-latencia-del-trazo.md` mide ambos y usa el fotograma para el umbral |
| 3 | RNF-02 frente a la Tabla 14 | El RNF-02 sitúa la medición en los sprints 1 y 6, y la Tabla 14 pone la prueba en el dispositivo físico en los sprints 1, 4 y 6 | Unificar en «sprints 1, 4 y 6» | Se mide en el sprint 1 con aproximación sintética y en el teléfono cuando esté disponible |
| 4 | Tabla 4, Código | Exige que el cambio entre por una solicitud de cambios, pero el repositorio todavía no tiene remoto | Admitir, mientras no haya remoto, el merge local con `--no-ff` precedido de `npm run ci` y de las E2E en verde | Merge local con `--no-ff` y etiqueta por sprint |
| 5 | HU-02 frente a Penpot | La especificación muestra la pista después de tres errores; la pantalla de Penpot se titula «Repaso · pista tras dos errores» | Corregir el nombre de la pantalla en Penpot | Tres errores (manda la especificación) |
| 6 | Tabla 9, Tarjeta | Menciona la «etapa de ayuda», pero no define sus valores ni cómo se recalcula; la Tabla 6 no dice con qué ayuda se repite una palabra nueva que falló | Añadir: «Sin repasos, guía; con repasos pero sin ningún “bien”, contorno; con al menos un “bien”, lienzo en blanco» | ADR-0018 |
| 7 | RF-01, HU-01 | Piden agrupar «por lección», pero no dicen con qué criterio. La lista oficial está en orden alfabético por pinyin | Que el autor defina las lecciones (por tema, por frecuencia o por complejidad de trazo) | Bloques de 10 en el orden de la lista, numerados por nivel (ADR-0011) |
| 8 | RF-15 | Dice «HSK 2 y 3», pero no aclara si las palabras que se repiten entre niveles cuentan una vez | Precisar «las palabras de HSK 2 y 3 que no estén en un nivel inferior» | Listas exclusivas: 147 y 298 palabras (ADR-0019) |
| 9 | Figura 2, Penpot | El texto ofrece tres puntos de partida y la figura, dos; Penpot pregunta HSK 1, 2 o 3. Los ritmos son 5, 10 y 20 en el ADR-0011 y 5, 10 y 15 en Penpot. Penpot tiene cuatro temas, pero las preguntas de la Figura 2 admiten como máximo tres opciones | Unificar al cerrar el sprint 5 | Pendiente (sprint 5) |
| 10 | HU-02; Tabla 6 | La Tabla 6 califica «otra vez» si hubo «un error o una pista», pero no dice si ver la animación del orden es una pista ni qué hace Deshacer con los errores. Penpot agrega las herramientas Deshacer y Ver trazos | Añadir a HU-02: «En la etapa evaluada, ver la animación cuenta como pista. Deshacer retrocede un trazo y no borra los errores» | ADR-0021 |
| 11 | HU-02, Penpot | Penpot solo tiene el «Aviso y banner» en línea, que desplaza el lienzo al aparecer. No hay componente para mensajes pasajeros | Agregar a Penpot un componente de mensaje fijo abajo al centro, en dos tonos (aviso ámbar con ícono y confirmación neutra) | ADR-0022 |
| 12 | HU-02; Penpot; ADR-0021 | Al revisar el sprint 3, el autor pidió quitar Ver trazos cuando no hay carácter dibujado, quitar Deshacer y Pinyin, y agregar un botón de pista y otro de diccionario. HU-02 dice «Se puede ver la animación del orden de los trazos» sin distinguir la etapa. Penpot no tiene componente de diálogo | Cambiar HU-02 a: «En la guía y el contorno se puede ver la animación del orden. Desde el contorno, un botón de pista muestra el siguiente trazo. El diccionario se abre desde la sesión; en la etapa evaluada pide confirmación». Actualizar las herramientas del lienzo en Penpot (Ver trazos, Pista, Diccionario y Audio) y agregar un componente de diálogo | ADR-0025 (sprint 4) |
| 13 | Tabla 6, Figura 3, §3.4, HU-04, Tabla 12 (ADR-05), Tabla 17; en la tesis: §3.10.2, Figura 15, Tabla 8, Anexo B (HU-04) y Anexo C (ADR-05) | Todos dicen que solo se usan «otra vez» y «bien», y que un error o una pista dan «otra vez». El autor decidió que un error suelto o una pista solo bajen a «difícil» | Usar tres calificaciones: sin errores ni pistas → «bien»; uno o dos errores en un carácter, o una pista → «difícil»; tres errores o más en un carácter, o abrir el diccionario en la etapa evaluada → «otra vez», con aviso al empezar la sesión y confirmación en un modal. Rehacer la Figura 3 (Figura 15 de la tesis) | ADR-0023 (aceptado por el autor). Implementado en el sprint 4 |
| 14 | Figura 3 y §3.4; ADR-0018 | La figura recorre las tres etapas de una palabra nueva seguidas, y una palabra fallada vuelve con contorno y lienzo seguidos. El estudiante escribe el mismo carácter tres o cuatro veces sin pausa | Intercalar: cada etapa es un turno de la cola y la palabra vuelve tres turnos más atrás; «otra vez» la manda al final, como dice la Tabla 6. Solo se repite seguido si no queda otra palabra. Rehacer la Figura 3 con la cola intercalada | ADR-0024 (sprint 4). El autor eligió la distancia de 3 turnos |
| 15 | HU-03, §3.4, RF-13; ADR-0011 | «Hasta el límite del ritmo elegido» no dice si el límite es por sesión o por día; por sesión, el estudiante puede abrir sesiones sin tope | Precisar HU-03 y el §3.4: «palabras nuevas hasta el límite diario del ritmo elegido; el estudiante puede pedir otro bloque cuando no queda nada pendiente» (Penpot, «Inicio · todo al día») | ADR-0026 (decisión del autor, sprint 4) |
