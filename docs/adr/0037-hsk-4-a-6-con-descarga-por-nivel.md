# ADR-0037. HSK 4 a 6 con descarga por nivel

- **Estado:** Aceptada (2026-12-01) y **revisada** por el [ADR-0041](0041-hsk-4-a-6-integrados-desde-la-instalacion.md) el mismo día: los puntos 3, 4, 6 y 7 (descarga por nivel) ya no rigen. Las glosas de HSK 4 a 6 esperan la revisión del autor
- **Fecha:** 2026-12-01 (sprint 7)
- **Revisa:** ADR-0014 (todo el paquete precacheado) y ADR-0019 (contenido de HSK 2 y 3)
- **Precisa:** ADR-0028 (nivel de las palabras nuevas), ADR-0033 (APK) y HU-11 (como máximo tres opciones por ajuste)
- **Implementa:** la idea I-1 del autor (HSK 4 a 6, solo con la lista de 2010)

## Contexto
El autor decidió el 2026-12-01 que HSK 4 a 6 entran en el sprint 7. Son 4 398 palabras de la lista de 2010 (598, 1 300 y 2 500), la misma fuente de las listas de HSK 1 a 3 (complete-hsk-vocabulary, commit `4ce901f`). Hay tres problemas:

- **El peso.** Con unos 2 000 caracteres nuevos, los trazos suman unos 10 MB, y el audio a 64k (ADR-0036) unos 42 MB más. Si todo va en la precaché del ADR-0014, la primera visita descarga más de 50 MB aunque la persona estudie solo HSK 1.
- **Las glosas en español.** El único diccionario chino-español abierto que encontramos, HISPACEDIC (versión 2012.01, SourceForge), cubre solo de 7 a 10 % de las palabras de HSK 4 a 6, y su licencia dice «GNU GPL y GNU LGPL» sin versión. No es compatible con CC BY-SA 4.0, la licencia de las glosas.
- **El repositorio público.** Hoy tiene 1,9 MB. Si se versionan los seis niveles con su audio, cada clon pesa unos 60 MB para siempre.

## Decisión
1. **Listas y tablas.**
   - `content/sources.json` agrega `wordlists/exclusive/old/{4,5,6}.json` del mismo commit, fijadas por SHA-256.
   - `content/data/hsk{4,5,6}.psv` tienen el mismo formato que las de HSK 1 a 3. El generador las valida igual: contra la lista del nivel, el pinyin contra CC-CEDICT (completo o por partes) y los trazos contra Make Me a Hanzi. Si algo no cuadra, no escribe nada.
   - Cuando una palabra tiene varias lecturas, la tabla elige la del vocabulario del HSK.
2. **Glosas en borrador escritas con IA** (decisión del autor).
   - `content/scripts/borrador-glosas.ts` las pide a un modelo por OpenRouter (`anthropic/claude-sonnet-5.5`, temperatura 0,2), por lotes de 50, a partir de los significados en inglés de CC-CEDICT que trae la lista. El estilo es el de las glosas de HSK 2 y 3: español de México, como máximo tres acepciones y sin punto final.
   - No forma parte de `content:build`. Se corre una vez por nivel; su salida se versiona y se revisa como cualquier tabla curada, y la cabecera de cada tabla declara el modelo, la fecha y el script.
   - La fuente de cada definición lo dice: «Borrador escrito con IA a partir de CC-CEDICT (CC BY-SA 4.0), pendiente de revisión del autor». Las glosas conservan la licencia de CC-CEDICT.
   - Costo: unos 0,20 USD por cada 600 palabras.
3. **Paquetes de HSK 4 a 6.**
   - Se generan en `public/content/hsk{4,5,6}/` con la misma forma que los de HSK 1 a 3, más el audio del ADR-0036. El manifiesto lista cada archivo con su tamaño y su SHA-256.
   - `caracteres.json` se escribe compacto, sin sangría, en los seis niveles, porque la sangría duplicaba su peso. La versión del contenido pasa a 1.2.0.
   - **No se versionan** (`.gitignore`). Salen de las fuentes fijadas con `npm run content:build`, así que son reproducibles. Solo se versiona `public/content/niveles.json`, un índice pequeño que dice, por nivel, cuántas palabras tiene, cuánto pesa y su versión.
   - La integración continua los genera con las fuentes en caché y comprueba que `public/content` (HSK 1 a 3 y el índice) no cambie.
4. **En la PWA, descarga por nivel** (revisa el ADR-0014).
   - HSK 1 a 3 siguen precacheados. Los archivos de `content/hsk{4,5,6}/` quedan fuera de la precaché (`globIgnores`).
   - En Ajustes, cada nivel de 4 a 6 muestra su tamaño y el botón «Descargar». La app lee el manifiesto, baja cada archivo, comprueba su SHA-256 y lo guarda en el almacenamiento de caché del navegador (Cache Storage, una caché por nivel: `memozi-hsk4`…). Al final guarda una marca de nivel completo. Si la descarga se corta, el nivel no cuenta como descargado y se puede reintentar. Mientras descarga, muestra el avance (B6).
   - El service worker sirve `content/hsk{4,5,6}/` desde esa caché, con soporte de peticiones por rango para el audio. Así funciona sin conexión (RNF-01).
   - «Borrar» elimina la caché del nivel. El progreso no se toca, porque se guarda por palabra.
   - Si la versión descargada no coincide con la del índice, Ajustes ofrece «Actualizar». Mientras tanto se sigue usando la descargada.
5. **En el APK, todo dentro** (decisión del autor; revisa el ADR-0033).
   - `npm run apk:sync` copia los seis niveles a `assets`. Ajustes los muestra como «Incluido», sin botones de descarga.
   - El APK pasa de 2,3 MB a unos 60 MB.
6. **Catálogo.**
   - La app carga HSK 1 a 3 y los niveles de 4 a 6 que estén disponibles. Al terminar una descarga, el nivel se agrega al catálogo sin recargar la página, y al borrarlo se quita.
   - `ContentWord.level` y el ajuste del nivel pasan a admitir de 1 a 6.
7. **Nivel de las palabras nuevas** (precisa el ADR-0028 y HU-11).
   - En la bienvenida (Figura 2) siguen solo HSK 1, 2 y 3, porque los otros niveles aún no están descargados.
   - En Ajustes aparecen HSK 1 a 3 y los niveles disponibles, en una rejilla de tres columnas. Con HSK 4 a 6 son seis opciones, más de las tres que permite HU-11 (propuesta a la especificación).
   - Si se borra el nivel elegido, las palabras nuevas salen del siguiente nivel disponible, con la regla del ADR-0028.

## Alternativas descartadas
- **Precachear los seis niveles.** La primera visita bajaría más de 50 MB y tardaría mucho (RNF-01 y HU-06 con una red móvil).
- **HISPACEDIC para las glosas.** Cubre menos del 10 % y su licencia no es compatible con CC BY-SA 4.0.
- **Que el asistente redacte las 4 398 glosas en la sesión, como las de HSK 2 y 3.** Es lento y caro en contexto. El modelo por OpenRouter hace lo mismo por unos centavos, y el resultado se revisa igual.
- **Versionar los paquetes de HSK 4 a 6.** Unos 60 MB en el historial del repositorio público (decisión del autor).
- **Descargarlos también en el APK.** Necesita el sitio publicado (HU-17), que espera el dominio. El autor prefirió un APK más grande y sin descargas.
- **Guardar los niveles en IndexedDB.** El audio necesita una URL que el reproductor pueda pedir. Con Cache Storage, el service worker la sirve tal cual y la CSP no cambia (con `blob:` habría que relajar `media-src`).
- **Partir las lecciones largas.** Ver el ADR-0038.

## Consecuencias
- El catálogo pasa de 595 a 4 993 palabras cuando se descargan los tres niveles.
- La primera visita a la PWA no crece por HSK 4 a 6. El APK sí crece (punto 5), y hay que volver a medirlo.
- Para correr las E2E y compilar el APK hay que correr antes `npm run content:build`, que descarga las fuentes la primera vez.
- **Pruebas:**
  - Unitarias: el generador con niveles de 4 a 6 y el parser de las respuestas del modelo; el estado de un nivel (incompleto, descargado, desactualizado); la descarga con un hash equivocado; el catálogo al agregar y quitar un nivel; y el ajuste del nivel con valores de 1 a 6.
  - E2E: descargar HSK 4 en Ajustes, estudiar sin conexión una palabra de HSK 4, borrar el nivel, y comprobar que la precaché no incluye HSK 4 a 6.
- **Riesgo:** una glosa en borrador puede ser imprecisa. Lo mismo que en el ADR-0019: la fuente lo declara, y el pinyin y los trazos se validan solos.
