# Sprint 5. Primer uso, avances y ajustes

- **Rama:** `sprint-5-primer-uso` (desde `main` en `sprint-4`)
- **Fecha:** 2026-11-30
- **Objetivo (Tabla 5):** HU-08, HU-09, HU-11, la búsqueda de HU-10, HU-18 y RF-17 si alcanza, y la evaluación heurística. Además, resolver la propuesta n.º 9 y los pedidos n.º 12 a 15 del autor (`docs/pendientes.md`).
- **Incremento esperado (Tabla 5):** la versión para la defensa.

## Punto de partida
La auditoría comparó la especificación, las pantallas de Penpot (Bienvenida 1 a 3, Inicio, Avances, Avances · sin datos, Cuenta, Ajustes y Ficha) y el código del borrador:

| # | Fuente | Hueco |
|---|---|---|
| 1 | Figura 2, HU-08, RF-10 | La bienvenida del borrador no tenía punto de partida, tema, sugerencia de instalar ni almacenamiento persistente. Penpot, en cambio, no tiene la práctica guiada ni la instalación |
| 2 | Propuesta n.º 9 | Ritmos de 5, 10 y 20 (ADR-0011) frente a 5, 10 y 15 (Penpot). Dos o tres puntos de partida. Cuatro temas frente a «como máximo tres opciones» |
| 3 | HU-09, RF-11, §3.5 | Avances sin desglose por nivel ni racha; las barras de actividad usaban un `style` en línea que la CSP bloquea. Inicio sin racha ni «últimos aprendidos» (Penpot) |
| 4 | HU-11, RF-13, Tabla 7 | Sin restablecer ni selector de los temas Pop y Té. La mano dominante se guardaba, pero no cambiaba nada. Penpot propone otros ajustes |
| 5 | HU-10, Tabla 7 | La búsqueda no aceptaba la ü como `v`, el español se buscaba como subcadena y faltaba «agregar a mi estudio» |
| 6 | HU-18, RNF-05 | Sin voz. Las voces de red de Chrome mandarían las palabras a Google |
| 7 | Tabla 14 | Sin evaluación heurística |
| 8 | `docs/pendientes.md` | Pedidos n.º 12 (confirmar al salir), 13 (actualizar la PWA a media sesión), 14 (Firefox en RNF-08) y 15 (evidencia de instalabilidad), e idea I-2 (importar desde la bienvenida) |

## Decisiones del autor al planear el sprint
1. **Ritmos de 5, 10 y 15**, los de Penpot.
2. **Temas como en Penpot:** tema (Calma, Pop o Té) y modo (claro, oscuro o sistema), con modo oscuro para los tres temas.
3. **El punto de partida funciona como si cada nivel fuera un mazo:**
   - las palabras nuevas salen del nivel elegido;
   - los repasos de todos los niveles se mezclan en la cola diaria;
   - no hace falta terminar un nivel para pasar a otro.

   Esto reemplaza la decisión de I-2 de dar por sabidas las palabras de los niveles saltados.
4. **En Ajustes manda Penpot, y el asistente ajusta lo demás.**
5. **Evaluación heurística en dos pasadas,** la del asistente y la del autor, más la prueba con tres personas.

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| HU-08, RF-10, Figura 2 | Como máximo tres pantallas antes de la primera práctica | `primer-uso.spec.ts`: tres pantallas y después la práctica con 一 | Cumple |
| HU-08 | Se pueden omitir | `primer-uso.spec.ts`: «Saltar» en la primera pantalla aplica los predeterminados; después de elegir, conserva lo elegido | Cumple |
| HU-08 | Ninguna pide correo ni datos personales | `primer-uso.spec.ts` y `ajustes.spec.ts`: sin campos de texto; la Cuenta no tiene nombre | Cumple |
| Figura 2 | Sugerir instalar y pedir almacenamiento persistente | `primer-uso.spec.ts`: `navigator.storage.persist()` se llama una vez; «Instalar» solo con el aviso del navegador; sin aviso, instrucciones. `instalacion.test.ts` | Cumple |
| HU-09, RF-11 | Aprendidas, por repasar y nuevas por nivel; actividad de 30 días; racha | `progress-stats.test.ts`, `avances.spec.ts` (con y sin datos), `accesibilidad.spec.ts` | Cumple |
| HU-10 | La búsqueda acepta carácter, pinyin sin tonos (también ü como `v`) o español | `search.test.ts`, `diccionario.spec.ts` | Cumple |
| Tabla 7 | «Salvo que el estudiante la agregue a su estudio» | `lessons.test.ts` (`prioritize`), `study.test.ts`, `diccionario.spec.ts` | Cumple |
| HU-11, RF-13 | Tres ritmos; como máximo tres opciones por ajuste; se aplica a la siguiente sesión; persiste | `settings.test.ts`, `study.test.ts`, `ajustes.spec.ts` | Cumple (sin mano dominante: propuesta n.º 16) |
| Tabla 7 | Restablecer sin borrar el progreso | `settings.test.ts` (también contra un respaldo anterior), `ajustes.spec.ts` | Cumple |
| RF-17 | Pop, Té y Calma oscuro | `design-tokens.test.ts` (seis temas, contraste AA), `accesibilidad.spec.ts` (axe en los seis temas), `ajustes.spec.ts` | Cumple |
| HU-18, RF-16 | Botón de audio solo si hay una voz en chino, en la ficha y en el repaso | `speech.test.ts`, `canvas-tools.test.ts`, `voz.spec.ts` (doble de `speechSynthesis`) | Cumple. Falta oírlo en el teléfono (sprint 6) |
| Tabla 14, usabilidad | Evaluación heurística | `docs/usabilidad/evaluacion-heuristica.md`, pasada del asistente | Parcial: faltan la pasada del autor y la prueba con tres personas |

### Pedidos del autor

| # | Pedido | Verificación | Decisión |
|---|---|---|---|
| 12 | Confirmar al tocar la X de la sesión | `session.test.ts` (`remainingWords`), `salir.spec.ts` (Escape, «Continuar sesión», «Guardar y salir», singular y plural) | Texto del autor. Practicar desde la ficha sale sin preguntar (no es una sesión) |
| 13 | Actualizar la PWA sin cortar una sesión | `actualizacion.spec.ts`, en los tres perfiles | `autoUpdate` no corta la sesión; se mantiene (ADR-0030) |
| 14 | Firefox no instala PWAs en computadora | `docs/mediciones/hu-06-instalacion.md` | Propuesta n.º 21 para RNF-08 |
| 15 | Evidencia de instalabilidad sin Lighthouse | `docs/mediciones/hu-06-instalacion.md` | E2E de criterios de Chromium y aviso propio; la captura de DevTools y el Lighthouse quedan como pasos manuales |
| Cierre 1 | En el lienzo en blanco de una palabra nueva, no mostrar el carácter junto a la definición | `sesion.test.ts`, `sesion.spec.ts` | La consigna conserva el pinyin y el significado en el mismo lugar, para que el lienzo no se mueva. Penpot sí lo muestra («Aprendizaje 4 · en blanco»; propuesta n.º 24) |
| Cierre 2 | En las palabras de varios caracteres, «Ver trazos» despinta todos y después los dibuja uno por uno, de izquierda a derecha | `cadena.test.ts` (también la alternativa descartada), `diccionario.spec.ts` | Cada animación tiene dos partes, despintar y dibujar; la cadena despinta todos antes de empezar. Vale para la ficha, la presentación y la ficha en la sesión |
| I-2 | Importar desde la bienvenida | `primer-uso.spec.ts` (respaldo válido entra a Inicio; dañado avisa y sigue) | Implementado. Importar desde otras apps sigue como idea |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde (tipos estrictos, lint, pruebas, cobertura y licencias). Merge local con `--no-ff` (propuesta n.º 4). `vite serve` también probado, porque cambió `main.ts` |
| Pruebas | 398 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: líneas 97,81 %, sentencias 98,05 %, funciones 99,30 % y ramas 94,20 % |
| Sin conexión | `actualizacion.spec.ts` abre sin red con la versión nueva; `sin-conexion.spec.ts` sigue en verde |
| Accesibilidad | axe sin violaciones en Inicio, Avances (con y sin datos), Cuenta, Ajustes con su diálogo y Acerca de, en los seis temas. Controles de 48 px en los nueve tamaños, incluidas las tarjetas de opción. Opciones como radios nativos y los interruptores como `role="switch"`. Cada gráfica tiene texto para lectores de pantalla |
| Privacidad | Solo voces locales (ADR-0029); el registro de peticiones de las E2E sigue sin salidas del origen |
| Idioma | Textos nuevos en `es.ts`; `strings.test.ts` admite listas |
| Licencias | Sin dependencias nuevas. «Acerca de y licencias» atribuye los datos y las fuentes (RNF-09) |
| Navegadores | Corrida final antes del merge: 185 E2E en verde y 37 omitidas a propósito, en la PC de casa (4,4 min). En dos de las cuatro corridas completas, Firefox cerró la página durante axe («Page crashed»); en una, también en el reintento. Solo, el archivo de accesibilidad pasa 3 de 3 en Firefox. Es la inestabilidad del sprint 4, que la suite en paralelo empeora: hay que vigilarla en el sprint 6 |

## Incremento
- **Primer uso** con las tres pantallas de Penpot:
  - qué hace MemoZi, que funciona sin conexión y sin cuenta, y la opción de importar un respaldo;
  - nivel y meta;
  - tema y modo, que se ven al elegirlos.

  Después vienen la práctica guiada con 一 y la pantalla «Llévala contigo»: instalar si el navegador lo permite, y la petición de almacenamiento persistente. «Saltar» y «Atrás» en cada pantalla.
- **Ajustes según Penpot:** apariencia (tema, modo y tamaño del texto), nivel de ayuda, nivel de las palabras nuevas, ritmo (5, 10 o 15 al día), audio, reducir movimiento y restablecer con confirmación. Sale la mano dominante (ADR-0028).
- **Pop oscuro y Té oscuro**, creados en Penpot y exportados con contraste AA.
- **Cuenta según Penpot:** sin datos personales, con el respaldo en la propia pantalla, el plan y «Acerca de y licencias».
- **Avances según Penpot:** palabras aprendidas por nivel (con las por repasar y las nuevas), racha con los 30 días de actividad, previsión de repasos a 7 días y aciertos por semana, más el estado vacío.
- **Inicio** agrega la racha de los últimos siete días y las últimas palabras aprendidas, que abren su ficha (ADR-0031).
- **Pronunciación** con la voz local del sistema en la ficha y en el lienzo (HU-18, ADR-0029).
- **Diccionario:** la ü se busca como `v` o `u:`, el español coincide al inicio de una palabra, los resultados de una búsqueda se ordenan por relevancia y la ficha permite «Agregar a mi estudio» (ADR-0032).
- **Salir a media sesión** pide confirmación y dice cuántas palabras faltan.
- **En el lienzo en blanco** de una palabra nueva, la consigna ya no muestra el carácter. **«Ver trazos»** despinta todos los caracteres de la palabra antes de dibujarlos uno por uno (pedidos del autor al cerrar el sprint).

## Decisiones
- **ADR-0028** (aceptado en lo esencial por el autor): ajustes de Penpot y punto de partida por nivel; revisa el ADR-0011 y el I-2.
- **ADR-0029** (propuesta): solo voces locales.
- **ADR-0030** (propuesta): `autoUpdate` sin cortar la sesión; completa el ADR-0014.
- **ADR-0031** (propuesta): avances por nivel, racha, previsión y aciertos.
- **ADR-0032** (propuesta): búsqueda con ü y relevancia, y «agregar a mi estudio».
- Propuesta n.º 9 resuelta, y propuestas nuevas n.º 16 a 24 (`docs/proceso-spec-driven.md`, §6).

## Desviaciones
1. **El archivo de Penpot del autor cambió.** El asistente creó los conjuntos de tokens «Pop oscuro» y «Té oscuro» y sus temas por la API de plugins (`design/penpot/exportar.js` repite la exportación). Los colores los derivó el asistente con el criterio de Calma oscuro y los validó con la prueba de contraste. El autor debe revisarlos en Penpot (propuesta n.º 17).
2. **La bienvenida muestra 学, no 永.** 永 no está en el paquete de HSK 1 a 3.
3. **Se omitieron cuatro elementos de Penpot:**
   - el altavoz de la barra de Ajustes, que no tiene una función clara;
   - el interruptor Recordatorios (RF-20, Won't);
   - el nombre del perfil, «Alex» (HU-08);
   - el botón «Pro · próximamente», que queda como texto. (El 2026-12-05 se quitó también el texto: el plan de pago es trabajo futuro, ADR-0053.)
4. **La actividad tiene 30 días (cinco o seis filas), no 28**, porque HU-09 pide 30.
5. **El pedido n.º 13 no tiene par rojo y verde.** La E2E pasó a la primera: era una verificación. Si hubiera fallado, el plan B era `registerType: 'prompt'`.
6. **La versión nueva del service worker se simula con una copia de `sw.js`.** Playwright no intercepta el script del service worker (ADR-0030).
7. **Lighthouse y la captura de DevTools no se hicieron.** El entorno del asistente no tuvo permiso para descargar Lighthouse y lanzar Chrome en la PC de casa. Quedan como pasos manuales en `docs/mediciones/hu-06-instalacion.md`.
8. **Pruebas que entraron con el código, sin su commit en rojo:**
   - `instalacion.test.ts` (`0da0e8e`);
   - el `color-scheme: dark` de las variantes oscuras de Pop y Té en el generador de tokens (`38743c9`), que antes solo declaraba Calma oscuro y ninguna prueba lo exige.
9. **Errores reales que encontraron las E2E:**
   - el aviso de instalación se perdía si el navegador lo daba antes de cargar el contenido; ahora se escucha desde `main.ts`;
   - `.mz-cuadricula` chocaba con la cuadrícula del lienzo;
   - en Cuenta, «Importar datos» desbordaba.

   Las capturas comparadas con Penpot encontraron los dos últimos.
10. **Las palabras agregadas a mi estudio no viajan en el respaldo:** viven en `meta`, como la fecha del último respaldo (ADR-0032).
11. **Las E2E tardan 4,5 min** (antes 2,9), por axe en los seis temas y por las pantallas nuevas.

## Retrospectiva
- **Lo que funcionó:**
  - Preguntar las cinco decisiones antes de escribir código. La del punto de partida cambió el diseño entero respecto al I-2.
  - Mover las cifras de Avances al dominio (`progress-stats`) antes de pintar nada: la pantalla solo dibujó números ya probados.
  - Comparar cada pantalla con su captura de Penpot a 390 × 844. Encontró dos fallas que ninguna prueba enunciaba.
  - Exportar de Penpot primero y comprobar que el JSON coincidía byte por byte antes de cambiarlo.
- **Lo que no funcionó:**
  - Una commit en rojo entró sin compilar porque un `;` cortó la cadena de `&&` en el comando. Se corrigió antes de seguir. Hay que encadenar la commit con `&&` después de `tsc`.
  - `context.route` no intercepta el script del service worker; se perdió una corrida en casa antes de cambiar de método.
  - La evaluación heurística del asistente no sustituye a una persona: ve la consistencia y el texto, no la comprensión.
- **Para el siguiente sprint (6):**
  - Prueba de humo en el teléfono con la PWA y el APK, oír la voz, medir la latencia y RNF-03, Firefox para Android y TalkBack. Instalar el SDK de Android.
  - Casos de la Tabla 7 para el respaldo (HU-12): aviso de 14 días en Inicio, compartir y falta de espacio.
  - Que el autor haga su pasada heurística, la prueba con tres personas y los pasos manuales de HU-06, y revise los ADR-0024, 0025 y 0027 a 0032 y las propuestas n.º 12 a 24.
  - Agregar Nielsen (1994) a la bibliografía de la tesis si se cita la evaluación heurística.

## Commits

| Commit | Tipo | Resumen |
|---|---|---|
| `7f21a06` / `730073a` | rojo / verde | Ajustes: ritmos 5/10/15, nivel de las nuevas, nivel de ayuda, tema y modo, restablecer (ADR-0028) |
| `373480c` | pruebas | Una versión nueva a media sesión no corta la sesión (pedido n.º 13, ADR-0030) |
| `a0f2fe1` / `647ae79` | rojo / verde | Voz local en la ficha y en el lienzo (HU-18, ADR-0029) |
| `b63bc0d` / `1a70990` | rojo / verde | Cálculo de avances: por nivel, racha, previsión, aciertos y últimos aprendidos (ADR-0031) |
| `8d3e2d7` / `e17d30b` | rojo / verde | Pantallas de Avances e Inicio (HU-09) |
| `66abf58` / `e845d24` | rojo / verde | Pop oscuro y Té oscuro desde Penpot (RF-17) |
| `0892594` / `38743c9` | rojo / verde | Pantallas de Ajustes, Cuenta y Acerca de (HU-11) |
| `c703cbe` / `0da0e8e` | rojo / verde | Primer uso, instalación, importar y confirmar al salir (HU-08, pedido n.º 12) |
| `7632a7d` / `6ff9f0d` | rojo / verde | Búsqueda con ü, relevancia y «agregar a mi estudio» (HU-10, ADR-0032) |
| `5f34aad` / `ab82eec` | rojo / verde | Evaluación heurística: «palabras» y días de la semana (A-01, A-02) |
| `e047a01` | documentos | Informe del sprint, trazabilidad, CHANGELOG, proceso y pendientes |
| `b386ea4` / `b7eca69` | rojo / verde | Sin el carácter en el lienzo en blanco de una palabra nueva (pedido del autor al cierre) |
| `1da4d72` / `4ec21a4` | rojo / verde | «Ver trazos» despinta todos y dibuja uno por uno (pedido del autor al cierre) |
| cierre | documentos | Los dos pedidos del cierre en el informe, la trazabilidad, el CHANGELOG y el proceso |
