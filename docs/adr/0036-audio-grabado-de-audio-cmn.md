# ADR-0036. Pronunciación con grabaciones libres de audio-cmn

- **Estado:** Aceptada (sprint 7, 2026-12-01). Queda pendiente la escucha marcada con **[Autor]** en la regla 4.
- **Fecha:** 2026-12-01
- **Revisa:** ADR-0029 (voz local del sistema)
- **Precisa:** ADR-0013 y ADR-0035 (fuentes fijadas), ADR-0014 (precaché), ADR-0033 (APK), RNF-09 (licencias)
- **Implementa:** HU-18 y RF-16; pedido n.º 32

## Contexto
El ADR-0029 resolvió la pronunciación con `speechSynthesis` y solo con voces locales. Tiene dos huecos:
- La WebView del APK no expone `speechSynthesis` (ADR-0033), así que el APK no tiene audio.
- En Chrome de escritorio sin paquete de idioma (lo común en Linux) tampoco hay botón.

El autor pidió audio propio (pedido n.º 32). El piloto con Qwen3-TTS del 2026-12-01 salió barato, pero cortó 一会儿 y alargó 行李箱: cada audio sintético necesitaría verificación. El autor eligió las grabaciones humanas de audio-cmn como fuente principal (2026-12-01).

**La fuente, revisada el 2026-12-01:**
- Repositorio `github.com/hugolpz/audio-cmn`, commit `f759a0f18f27690742957619e1248ed91e9b3f2c` (2026-10-26). Pesa 445 MB en total.
- `24k-abr/hsk/cmn-{hanzi}.mp3`: 8 596 archivos MP3 mono a 22,05 kHz, con tasa media de 24 kbps. Las mismas palabras están en `18k-abr/`, `64k/` y `96k/`; según `compress-raw.bash`, todas salen con `lame` de las mismas grabaciones FLAC, y `64k/hsk/` es MP3 mono a 22,05 kHz con tasa fija de 64 kbps.
- **Licencia:**
  - El repositorio no tiene archivo LICENSE (GitHub no detecta licencia). El README dice «CC-by-sa» y remite al readme de Shtooka.
  - El readme original de la colección (`packs.shtooka.net/cmn-caen-tan/readme.txt`, consultado en archive.org) dice: «Copyright (c) 2009 Yue Tan … licence Creative Commons Attribution Share Alike 3.0 United States». Grabado en la Universidad de Caen con Shtooka Recorder.
  - Las 1 707 sílabas sueltas son de otra voz (Chen Wang). El README dice «CC-by-sa» sin versión.
- **Cobertura de nuestras 595 palabras:** 569 (96 %).

| Nivel | Palabras | Con audio | Faltan | Peso a 24k | Peso a 64k |
|---|---|---|---|---|---|
| HSK 1 | 150 | 142 | 北京, 不客气, 出租车, 打电话, 火车站, 说话, 下雨, 中国 | 0,56 MB | 1,35 MB |
| HSK 2 | 147 | 140 | 唱歌, 打篮球, 第一, 手机, 玩, 羊肉, 早上 | 0,56 MB | 1,36 MB |
| HSK 3 | 298 | 287 | 冰箱, 超市, 除了, 词语, 果汁, 面条, 爬山, 上网, 使, 洗手间, 行李箱 | 1,21 MB | 2,93 MB |
| **Total** | **595** | **569** | **26** | **2,33 MB** | **5,64 MB** |

- **Riesgo de lectura.** Cada archivo se nombra solo por el hanzi, no por el pinyin. Según CC-CEDICT, 71 de nuestras palabras tienen más de una lectura. La mayoría tienen una lectura rara que no confunde, pero hay casos de riesgo real:
  - Partículas leídas aisladas: 的, 了, 得, 地, 着, 吧, 吗, 呢, 啊.
  - Caracteres con dos lecturas comunes: 长, 还, 为, 好, 少, 只, 种, 教, 差, 难, 和, 都, 分, 更, 要.
  - Palabras con tono neutro que cambia el sentido o se pronuncia con tono pleno: 东西, 多少, 告诉, 妻子, 地方, 故事, 过去, 女人, 便宜.

## Decisión
1. **Fuente fijada (ADR-0013 y ADR-0035).**
   - `content/sources.json` agrega audio-cmn con la URL por commit (`raw.githubusercontent.com/hugolpz/audio-cmn/f759a0f…/64k/hsk/`) y la licencia.
   - Un manifiesto `content/data/audio-cmn.psv` lista cada palabra usada, su archivo de origen y su SHA-256.
   - `build-content.ts` descarga los archivos a `content/sources/audio-cmn/` (sin versionar) y verifica cada hash. Si uno no coincide, falla.
   - No se hace una copia fijada aparte, como la de CC-CEDICT: la URL lleva el commit y es estable, y los bytes ya quedan versionados una vez en `public/content/`.
2. **Sin transcodificar.** Los MP3 se copian byte a byte a `public/content/hskN/audio/<número>.mp3`. Se nombran por número y no por hanzi, para no tener rutas Unicode en Workbox ni en el APK.
   - Copiarlos sin cambios no crea una obra derivada y deja verificar el hash contra la fuente.
   - MP3 se reproduce en Chromium, Firefox y la WebView de Android.
   - `palabras.json` agrega el campo opcional `audio` en cada palabra. Es compatible hacia atrás: el esquema sigue en 1 y la versión del contenido pasa a 1.2.0.
3. **Calidad: 64k** (decisión del autor, 2026-12-01). Se usa la carpeta `64k/hsk/` del mismo commit. HSK 1 a 3 pesa 5,64 MB, 2,4 veces más que a 24k.
4. **Revisión de la lectura.**
   - Una tabla `content/data/audio-revision.psv` anota cada palabra de riesgo (unas 35, la lista del contexto) con «bien» o «descartar», y quién la escuchó.
   - **[Autor]** escucha esas palabras. Una descartada se trata como faltante. Mientras no la escuche, la palabra queda «pendiente» y conserva su audio.
   - En HSK 4 a 6 no hay lista de riesgo escuchada en este sprint: solo la comprobación automática. Queda como trabajo futuro, igual que las glosas en borrador (ADR-0037).
   - Además, una comprobación automática hecha una sola vez fuera de la generación (`content/scripts/manifiesto-audio.ts`, con `ffprobe` y `ffmpeg`): la duración está entre 0,3 s y 0,9 s por carácter más 1 s, y el pico supera −30 dB (no es silencio). Las que fallan se agregan a la misma tabla como «pendiente».
5. **Las palabras que faltan.** **Decisión del autor (2026-12-01): opción A.** El audio que falta queda como trabajo futuro, también en HSK 4 a 6. Las opciones que se consideraron:
   - **A.** Usar la voz del sistema donde exista (el comportamiento actual). En el APK, esas 26 se quedan sin audio.
   - **B.** A, más 玩 y 使 tomadas de las sílabas de Chen Wang (`wan2`, `shi3`), que son otra voz y tienen una licencia sin versión.
   - **C.** A, más grabaciones de una persona nativa en **Lingua Libre**: 24 o 26 palabras, unos 15 minutos de grabación, que se publican en Wikimedia Commons con CC BY-SA 4.0.
   - **D.** Qwen3-TTS (Apache-2.0), marcado como «voz sintética» en la licencia y en la ficha, con la verificación del piloto.
6. **Reproductor (revisa la regla 1 del ADR-0029).**
   - Un adaptador `src/ui/audio.ts` con `HTMLAudioElement`. La prioridad es la grabación, después la voz local del sistema (con las reglas del ADR-0029) y después nada.
   - El botón aparece si hay alguna de las dos.
   - El ajuste Audio (ADR-0028) apaga ambas. Su interruptor se muestra si alguna palabra tiene audio, o sea casi siempre.
   - Las grabaciones se reproducen a velocidad 1,0. El 0,8 del ADR-0029 queda solo para la voz sintetizada.
   - En el repaso sigue sin contar como pista (ADR-0029, regla 2).
7. **Sin conexión.**
   - El audio de HSK 1 a 3 se precachea: se agrega `mp3` a `globPatterns`. Son 5,6 MB más: el contenido pasa de unos 3,8 MB a unos 9,5 MB. Cumple RNF-01 con todo el contenido, y cada archivo queda muy por debajo del tope de 5 MB por archivo de Workbox.
   - En el APK va dentro de `assets`.
   - El audio de HSK 4 a 6 va dentro de la descarga de cada nivel (ADR-0037, que revisa el ADR-0014). Medido a 64k el 2026-12-01: HSK 4, 568 de 598 palabras y 6,0 MB; HSK 5, 1 194 de 1 300 y 12,9 MB; HSK 6, 2 152 de 2 500 y 23,7 MB. En total, 3 914 de 4 398 palabras y 42,6 MB.
   - El service worker sirve el audio descargado con peticiones por rango (`rangeRequests`), que Safari y algunas WebView piden para un `<audio>`.
8. **CSP.** No cambia: `media-src` cae en `default-src 'self'`. Una E2E comprueba que reproducir no deja violaciones.
9. **Licencia y atribución (RNF-09).**
   - `public/content/hskN/licencias/audio-cmn.md` lleva este texto: «Grabaciones: Yue Tan, Universidad de Caen (2009), colección Shtooka (SWAC), CC BY-SA 3.0 Estados Unidos. Selección y compresión: Hugo Lopez y colaboradores (audio-cmn, commit f759a0f). Sin modificaciones».
   - La atribución aparece también en «Acerca de y licencias» y en el README.
   - El audio conserva su licencia. La app es AGPL-3.0, y ambas obras se agregan sin mezclarse.

## Alternativas descartadas
- **Qwen3-TTS como fuente principal.** Es barato, pero en el piloto falló en una de tres palabras y cada archivo necesita verificarse. El autor prefirió la voz humana.
- **Voces comerciales (Google, ElevenLabs, OpenAI, Microsoft).** Sus términos restringen las salidas, y eso choca con un paquete de contenido abierto.
- **Copiar el repositorio completo.** Pesa 445 MB, y de HSK 1 a 3 usamos 5,6 MB.
- **Transcodificar a Opus.** Desde los MP3 de 64k bajaría el peso, pero sería una segunda compresión con pérdida, volvería obra derivada cada archivo e impediría verificar el hash contra la fuente. Para pesar menos está la carpeta `24k-abr/`, que el autor descartó.
- **Armar las que faltan con piezas** (打 + 电话, 不 + 客气). Rompe el sandhi (不客气 se dice *bú kèqi*) y el tono neutro (早上, 除了). Además, 北京, 词语 y 果汁 no se pueden armar.
- **Seguir solo con la voz del sistema.** El APK quedaría sin audio.

## Consecuencias
- El APK y Chrome de escritorio tienen audio en 569 palabras (o en menos, si la revisión descarta alguna).
- La precaché crece 5,6 MB. Hay que volver a medir la primera instalación (`docs/mediciones/hu-06-instalacion.md`) y el tamaño del APK, que hoy es de 2,3 MB.
- La integración continua descarga 569 archivos pequeños para verificar la reproducibilidad. Si GitHub falla, falla ese paso, igual que con Make Me a Hanzi.
- **Pruebas:**
  - Unitarias: el orden de prioridad del reproductor y la validación del manifiesto (hash, archivo existente, sin audio para las palabras descartadas).
  - E2E: `HTMLMediaElement.play` sustituido por un doble, el botón con grabación y sin voz del sistema, y el ajuste apagado.
  - Prueba de humo en el teléfono: el autor confirma que suena.
- **Riesgo:** queda una lectura equivocada que nadie escuchó. Se limita con la revisión del punto 4 y con un enlace de «reportar audio» en el README.
