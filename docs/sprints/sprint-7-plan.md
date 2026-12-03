# Sprint 7. Plan y decisiones del autor (traspaso de la sesión de planeación)

- **Rama:** `sprint-7-<tema>`, desde `main` en `sprint-6` (`f818551`).
- **Fecha del plan:** 2026-12-01.
- **Origen:** este plan lo preparó la sesión de planeación con el autor. Al cerrar el sprint, su contenido pasa a `docs/sprints/sprint-7.md` y este archivo se borra.

## 1. Alcance
1. **Audio de audio-cmn** (pedido n.º 32). Borrador del ADR-0036 ya en `docs/adr/`.
2. **HSK 4 a 6, con descarga por nivel** (idea I-1, solo HSK 2.0). Va en el ADR-0037, que revisa el ADR-0014 y el ADR-0019.
3. **Lecciones por tema guiadas por el HSK Standard Course** en los seis niveles (pedido n.º 33, propuesta n.º 7). Va en el ADR-0038, que revisa el ADR-0011.
4. **Ficha: radical con su significado y «Origen»**. Va en el ADR-0039. **Significado del carácter solo** (pedido n.º 37, 2026-12-02): va en el ADR-0048.
5. **Alinear la app y Penpot** (sección 4). Tableta y escritorio en el ADR-0040.
6. **HU-17** (Tabla 5): el sitio sin terceros, la cabecera `frame-ancestors` (ADR-0027) y la política de privacidad. **El dominio queda pendiente**, así que se prepara todo menos la publicación.
7. **Cierre.** El autor todavía no sabe si este es el último sprint. C-1 y C-2 se deciden al cerrar.

## 2. Decisiones del autor (2026-12-01)

**Audio**
- La fuente es audio-cmn.
- Las palabras sin audio **se quedan sin audio por ahora**: es trabajo futuro, también en HSK 4 a 6. Corresponde a la opción A del ADR-0036.
- **Calidad: 64k** (decisión del autor, 2026-12-01, sesión C). HSK 1 a 3 pesa 5,64 MB en la precaché; los niveles 4 a 6 pesan unas 2,4 veces más que a 24k.

**Contenido y lecciones**
- **HSK 4 a 6 entra en este mismo sprint.**
- **Glosas:** se escriben con IA si no hay un diccionario chino-español abierto que sirva. HISPACEDIC está en SourceForge con licencia GPLv2: revisar si es «v2 o posterior» y cuántas palabras cubre. Si es «solo v2», no es compatible con CC BY-SA y no se usa.
- **Licencias de las traducciones:** cada una conserva la licencia de su fuente.
  - Las glosas que salen de CC-CEDICT van con CC BY-SA 4.0.
  - El «Origen» traducido de Make Me a Hanzi (`dictionary.txt`) va con LGPL-3.0.
  - Los títulos de los temas son propios y van con CC BY-SA 4.0.
  - Lo que se escriba con IA se declara en el campo de fuente, como en el ADR-0019.
- **Temas guiados por el Standard Course.** El autor no tiene los libros: se buscan las listas en internet y se citan (sección 3).

**Diferencias con Penpot** (la tabla B, con el detalle en la sección 4)
- **Se agregan a la app:**
  - B1: el radical con su significado en la ficha;
  - B2: el «Origen» con «Leer más»;
  - B4: «Borrar búsqueda» cuando no hay resultados;
  - B6: los estados de carga del diccionario y de la ficha;
  - B9: los diseños de tableta y escritorio como en Penpot.
- **Se quitan de Penpot:**
  - B3: el banner «Sin conexión»;
  - B5: «Ver el diccionario» en Inicio;
  - B7: la cuadrícula a elegir;
  - B8: el pincel con presión;
  - **el panel «Ajustes rápidos» de la tableta**.
- **Se corrige Penpot** en todo lo que la app ya decidió (grupo A, sección 4).

**Pendiente**
- El dominio del sitio (HU-17).

## 3. Datos de la planeación (verificados el 2026-12-01)

### audio-cmn
- **Repositorio:** `github.com/hugolpz/audio-cmn`, commit `f759a0f18f27690742957619e1248ed91e9b3f2c`. Pesa 445 MB en total.
- **Archivos:** `24k-abr/hsk/cmn-{hanzi}.mp3`, 8 596 archivos (también vienen en 18k, 64k y 96k).
- **Licencia:**
  - El repositorio no tiene archivo LICENSE.
  - El readme de Shtooka, consultado en archive.org, dice «Copyright (c) 2009 Yue Tan… CC BY-SA 3.0 United States».
  - Las sílabas de Chen Wang dicen «CC-by-sa», sin versión.
- **Cobertura en HSK 1 a 3:** 569 de 595 palabras, 2,33 MB a 24k y 5,64 MB a 64k. Las 26 que faltan están en el ADR-0036.
- **Cobertura en HSK 4 a 6:** sin audio quedan 30 de 598, 106 de 1 300 y 348 de 2 500 palabras. El audio pesa 2,5, 5,3 y 9,7 MB a 24k.
- **Riesgo de lectura:** los archivos se nombran solo por el hanzi. Según CC-CEDICT, 71 palabras de HSK 1 a 3 tienen varias lecturas; las ~35 de riesgo se listan en el ADR-0036. El autor las escucha.

### HSK 4 a 6
- **Fuente:** `wordlists/exclusive/old/{4,5,6}.json` de complete-hsk-vocabulary, el mismo commit `4ce901f` que ya usa `content/sources.json`.
- **Palabras:** 598, 1 300 y 2 500, en total 4 398.
- **Caracteres nuevos:** 453, 639 y 922, unos 2 014. Make Me a Hanzi tiene los trazos de todos.
- **Peso:** a unos 4,9 KB de trazos por carácter, son unos 10 MB más. Hay archivos que pasarían el tope de 5 MB por archivo de la precaché, de ahí la descarga por nivel:
  - HSK 1 a 3 sigue precacheado;
  - cada nivel de 4 a 6 se descarga desde Ajustes, con sus trazos y su audio, y se guarda para usarlo sin conexión.
- **Etimología de Make Me a Hanzi:** traen pista 541 de los 618 caracteres de HSK 1 a 3 y 2 439 de los 2 632 de HSK 1 a 6. Sin pista, la sección «Origen» no se muestra; 永, el ejemplo de Penpot, no tiene.

### Standard Course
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

## 4. Penpot frente a la app
El archivo de Penpot se lee por HTTP con el servidor MCP (`localhost:4401/mcp`, herramienta `execute_code`). Se llama «Nuevo Archivo 1» y tiene las páginas 00 a 08. Antes de escribir en Penpot se exporta una copia.

### Grupo A: se corrige Penpot (la app ya decidió)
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

### Grupo B: lo que Penpot tenía y la app no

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

## 5. Orden por riesgo
1. **Lo que depende de otras personas:** el autor habla con la asesora del alcance (HSK 4 a 6) y se manda al asesor de contenido una muestra del reparto por temas.
2. **ADR-0037 y los paquetes de HSK 4 a 6:** las listas fijadas, el pinyin contra CC-CEDICT, los trazos, las glosas en borrador y la descarga por nivel con caché sin conexión. Es lo más arriesgado.
3. **Audio (ADR-0036):** HSK 1 a 3 precacheado y de 4 a 6 dentro de la descarga de cada nivel. El autor escucha las ~35 de riesgo. La calidad ya está decidida: 64k.
4. **Lecciones por tema (ADR-0038)** en los seis niveles.
5. **Ficha (ADR-0039):** radical y Origen.
6. **Interfaz:** B4, B6 y B9 (ADR-0040).
7. **Penpot:** el grupo A y lo que se quita del grupo B.
8. **HU-17 sin el dominio.**
9. **Cierre:**
   - el informe;
   - la trazabilidad;
   - el CHANGELOG;
   - medir de nuevo la instalación y el peso del APK;
   - la fusión con `--no-ff` y la etiqueta `sprint-7`;
   - el push lo hace el autor con `!`.

## 6. Notas para la sesión
- El trabajo pesado (E2E, Gradle, generar el contenido de HSK 4 a 6) va en la PC de casa (`ssh emilio@10.8.0.4`, copia en `~/trabajo/memozi-mvp`).
- **Al abrir el sprint hay cambios del autor sin commit:** ADR-0011, la propuesta n.º 7 en `docs/proceso-spec-driven.md` y las filas n.º 33 y 34 de `docs/pendientes.md`. Preguntarle si se hace la commit, y si borra la fila n.º 34, que ya se hizo en el sprint 6.
- **Lo que quedó del sprint 6:** importar en el APK con el selector propio no se probó en el teléfono.
- **Sin push:** lo hace el autor.
