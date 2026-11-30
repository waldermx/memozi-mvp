# Sprint 3. Escritura y diccionario con el diseño de Penpot

- **Rama:** `sprint-3-escritura` (desde `main` en `sprint-2`)
- **Fecha:** 2026-11-30
- **Objetivo (Tabla 5):** la experiencia de escritura de HU-02 y la pantalla de lecciones de HU-01 con el diseño de Penpot; ficha del carácter (HU-10) y los cuatro temas (RF-17) si alcanza.
- **Incremento esperado (Tabla 5):** se escribe un carácter con sus tres etapas, aviso y pista, en la interfaz definitiva.

## Punto de partida
Al cerrar el sprint 2 la interfaz seguía siendo la del borrador (ADR-0012: estilos a mano, sin tokens). La auditoría contra Penpot, HU-02 y la guía de estilo encontró estos huecos:

| # | Fuente | Hueco |
|---|---|---|
| 1 | Penpot, RF-17 | Los colores, radios y tipografías se escribían a mano. Faltaban tres de los cuatro temas |
| 2 | RNF-05, Penpot | Las tipografías no estaban en el proyecto; la app dependía de las fuentes del sistema |
| 3 | HU-02 | El aviso del trazo equivocado no llevaba ícono; la pista al tercer error no tenía prueba |
| 4 | Penpot | Faltaban la presentación previa, las cuatro herramientas bajo el lienzo, la cuadrícula y el indicador de pasos |
| 5 | HU-01 | El diccionario no mostraba el estado de cada palabra ni se podía filtrar |
| 6 | HU-10 | La ficha no tenía próximo repaso, orden de trazos ni palabras con el carácter |
| 7 | RF-13 | El tamaño de texto elegido no escalaba las tipografías de Penpot |

## Historias y criterios

| Historia o requisito | Criterio | Verificación | Estado |
|---|---|---|---|
| HU-02 | Tres etapas: guía, contorno y lienzo en blanco | `sesion.spec.ts` («una palabra nueva pasa por la presentación, guía, contorno y lienzo en blanco») | Cumple |
| HU-02 | El trazo correcto se fija; el equivocado muestra un aviso ámbar con ícono | `sesion.spec.ts` (colores de error del tema e ícono visible), `mensajes.test.ts` | Cumple |
| HU-02 | Pista tras tres errores en el mismo trazo | `character-attempt.test.ts`, `sesion.spec.ts` («la pista aparece al tercer error») | Cumple |
| HU-02 | Se puede ver la animación del orden | `sesion.spec.ts` («ver trazos durante el repaso cuenta como pista»); en la etapa evaluada cuenta como pista (ADR-0021) | Cumple |
| HU-01 | Lecciones con el diseño de Penpot, estado de cada palabra y filtros por nivel y estado | `word-status.test.ts`, `diccionario.spec.ts` | Cumple |
| HU-10 | Ficha con animación, orden de trazos, próximo repaso, palabras con el carácter y práctica | `word-status.test.ts`, `diccionario.spec.ts` | Cumple, sin radical ni origen (desviación 2) |
| RF-17 | Calma, Calma oscuro, Pop y Té generados desde la exportación de Penpot, con contraste AA | `design-tokens.test.ts`, `accesibilidad.spec.ts` (axe en los cuatro temas) | Parcial: el selector de tema llega con Ajustes (sprint 5) |
| RF-13 | El tamaño de texto escala todas las tipografías | `design-tokens.test.ts` | Cumple en el CSS; el control sigue en Ajustes |

## Definición de terminado (Tabla 4)

| Aspecto | Resultado |
|---|---|
| Código | `npm run ci` en verde (tipos estrictos, lint, pruebas, cobertura y licencias). Merge local con `--no-ff` (propuesta n.º 4) |
| Pruebas | 254 pruebas unitarias, de integración y de arquitectura. Cobertura del núcleo: líneas 98,25 %, sentencias 98,38 %, funciones 100 % y ramas 93,46 % |
| Sin conexión | `sin-conexion.spec.ts` en verde. Las cinco familias tipográficas se sirven desde la app y entran en el precache |
| Accesibilidad | axe sin violaciones en el diccionario, la ficha, la presentación y el lienzo en los cuatro temas. Controles de 48 px. El aviso ámbar tiene contraste de 10,6:1 a 12,6:1 para el texto y de 4,1:1 a 5,8:1 para el ícono |
| Privacidad | Ninguna petición sale del origen: las fuentes dejaron de depender del sistema y no se usa ningún CDN |
| Idioma | Textos nuevos en `es.ts`. `strings.test.ts` recorre ahora también las subcarpetas de `src/ui` |
| Licencias | Licencia OFL de las cinco fuentes en `public/licencias/fuentes/` |
| Navegadores | 82 E2E en verde y 2 omitidas, en los tres perfiles, en la PC de casa (3,5 min) |

## Incremento
- Los cuatro temas salen de los tokens de Penpot con un generador (`npm run design:tokens`), y una prueba exige que el CSS publicado coincida con la exportación.
- Las fuentes de Penpot se sirven desde la app, recortadas a los glifos que usa MemoZi y con los ejes variables fijados.
- Hay 25 íconos y los componentes de Penpot como funciones del DOM (ADR-0020).
- Las palabras nuevas empiezan con la presentación; después vienen guía, contorno y lienzo en blanco con su indicador de pasos.
- Bajo el lienzo están Deshacer, Ver trazos y Pinyin, con reglas de calificación en el dominio (ADR-0021).
- Los mensajes son un *toast* fijo abajo al centro que no mueve el diseño. Los avisos son ámbar con ícono y no caducan; las confirmaciones se retiran a los 6 s (ADR-0022).
- El diccionario muestra el estado de cada palabra y filtra por nivel y estado. La ficha muestra el orden de los trazos, el próximo repaso y las palabras que comparten el carácter.

## Decisiones
- **ADR-0020** (sustituye al 0012): componentes de Penpot como funciones del DOM nativo, sin framework, con tokens generados.
- **ADR-0021** (propuesta): presentación previa, pista al tercer error, Ver trazos como pista en la etapa evaluada y Deshacer que conserva los errores.
- **ADR-0022** (propuesta): mensajes en una sola región fija `role="status"`, por pedido del autor. Se aparta del «Aviso y banner» en línea de Penpot.
- Propuestas a la especificación n.º 10 y 11.

## Desviaciones
1. **Un par de colores se corrigió en el CSS, no en Penpot.** En Té, el texto de la navegación activa y el pinyin sobre la tarjeta de acento daban 2,51:1. Se usa `--mz-on-accent`, que ya existe en los tokens. Penpot no cambia.
2. **La ficha no muestra radical ni origen.** Penpot los muestra, pero el paquete de contenido no trae esos datos. Agregarlos exige otra fuente con licencia compatible; se deja para cuando el autor la elija.
3. **El botón de Audio no aparece.** Pertenece a HU-18 (Could, sprint 5) y no debe mostrarse sin voz en chino (ADR-0021).
4. **El mensaje no es el «Aviso y banner» de Penpot** (ADR-0022). Lo pidió el autor durante el sprint.
5. **Tres commits no tienen su par rojo.** `a57a876` agregó la prueba del escalado junto con el arreglo. `a013f40` y `58a8716` los hizo un modelo más barato, durante la pausa por créditos (ver la sección 3 del proceso), con prueba e implementación en el mismo commit. La revisión posterior encontró que el aviso había perdido el ámbar y el ícono y que el error de respaldo caducaba; eso se corrigió con un par rojo y verde (`871421b` / `f012af7`).

## Retrospectiva
- **Lo que funcionó:**
  - Generar el CSS desde la exportación de Penpot con una prueba de coincidencia. Ningún color se escribió a mano y el contraste de los cuatro temas se comprueba en la integración.
  - Poner las reglas de pista y deshacer en el dominio (`character-attempt`). La librería de trazos quedó como una sola pieza de la interfaz.
  - La señal `data-listo` del lienzo eliminó las fallas intermitentes de las E2E que trazaban antes de que Hanzi Writer arrancara.
- **Lo que no funcionó:**
  - Una sola commit grande (`dffebac`) juntó la sesión, el diccionario y la ficha. Revisarla cuesta más que tres incrementos separados.
  - Delegar a un modelo más barato produjo código correcto y probado, pero se saltó dos requisitos (HU-02 y WCAG 2.2.1) que solo aparecían en la especificación, no en el pedido.
- **Para el siguiente sprint:**
  - La revisión del autor de este incremento dejó ocho pedidos en `docs/pendientes.md`: herramientas del lienzo, diccionario con encabezado fijo, adaptación a cualquier pantalla y animación carácter por carácter.
  - Repaso completo con la fecha del próximo repaso al terminar cada palabra (HU-04, RF-05) y el límite de palabras nuevas por día (RF-02).

## Commits
| Commit | Tipo | Resumen |
|---|---|---|
| `44850fb` / `4f91e00` | rojo / verde | Cuatro temas generados desde Penpot con contraste AA |
| `d86eeed` / `fc8b914` | rojo / verde | Intento de carácter: pista al tercer error, deshacer y ver trazos |
| `840c221` | documentos | ADR-0020 y ADR-0021 |
| `374c1ea` / `5066314` | rojo / verde | Fuentes autoalojadas y recortadas con licencia OFL |
| `7de1071` / `bdaf374` | rojo / verde | Componentes de Penpot con nombre accesible y 25 íconos |
| `e57f2ec` / `97fc6ef` | rojo / verde | Estado de la palabra, filtros, próximo repaso y palabras con el carácter |
| `abc27ce` / `dffebac` | rojo / verde | Sesión, diccionario y ficha con los componentes de Penpot |
| `a57a876` | arreglo | Las tipografías escalan con el tamaño de texto (RF-13) |
| `a013f40`, `58a8716` | arreglo | Mensajes como *toast* fijo y rótulo «Contorno» en el repaso (ADR-0022) |
| `871421b` / `f012af7` | rojo / verde | Aviso ámbar con ícono y errores que no caducan |
