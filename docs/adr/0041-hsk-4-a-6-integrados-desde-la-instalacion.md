# ADR-0041. HSK 4 a 6 integrados desde la instalación

- **Estado:** Aceptada (decisión del autor, sprint 7, 2026-12-01)
- **Fecha:** 2026-12-01
- **Revisa:** ADR-0037 (puntos 3, 4, 6 y 7: paquetes sin versionar, descarga por nivel y catálogo que crece), ADR-0014 (precaché)
- **Se apoya en:** ADR-0036 (audio), ADR-0038 (lecciones)

## Contexto
El ADR-0037 dejó HSK 4 a 6 fuera de la precaché: cada nivel se descargaba desde la tarjeta «Más niveles» de Ajustes, y sus paquetes no se versionaban. Al probarlo, el autor decidió el 2026-12-01 que los seis niveles deben estar disponibles desde el inicio, sin un paso de descarga.

**Peso medido el 2026-12-01** (`content:build`, versión 1.2.0). HSK 4 a 6 suman 8,7, 18 y 33 MB, de los que 42,6 MB son audio a 64k. Sin el audio, palabras, trazos y licencias suman unos 17 MB.

## Decisión
1. **Se versionan los seis niveles** en `public/content` (decisión del autor; revierte el punto 3 del ADR-0037). Se quitan las líneas de `public/content/hsk{4,5,6}/` del `.gitignore`. El repositorio crece unos 60 MB, casi todo audio. La integración continua ya no necesita generar los paquetes.
2. **Precaché sin el audio de HSK 4 a 6** (decisión del autor):
   - La precaché incluye `palabras.json`, `caracteres.json`, el manifiesto y las licencias de los seis niveles, y el audio de HSK 1 a 3, como hasta ahora.
   - El audio de HSK 4 a 6 queda fuera (`globIgnores` solo para `content/hsk{4,5,6}/audio/`). El service worker lo guarda la primera vez que suena (CacheFirst, una caché `memozi-audio`, con peticiones por rango). Como `<audio>` pide por rangos y una respuesta parcial no se guarda, la app trae antes el archivo completo y luego lo reproduce. Sin conexión, una palabra de HSK 4 a 6 que nunca sonó se queda sin audio y usa la voz del sistema si la hay (ADR-0036).
   - Si un archivo supera el tope por archivo de la precaché (`maximumFileSizeToCacheInBytes`), se sube el tope al tamaño medido; no se parte el archivo.
3. **Se quita la descarga por nivel** (revierte el punto 4 del ADR-0037): la tarjeta «Más niveles», su puerto y su adaptador de caché, y los textos `niveles`. `content:build` sigue generando `niveles.json` y los manifiestos con el tamaño y el SHA-256 de cada archivo, como resumen del paquete, pero la app ya no los lee. Al arrancar, la PWA borra las cachés `memozi-hsk4` a `memozi-hsk6` de quien había descargado un nivel, porque esos archivos ya están en la precaché.
4. **Catálogo.** Al arrancar, la app carga las palabras de los seis niveles (2,4 MB) y los trazos de HSK 1 a 3. Los trazos de HSK 4 a 6 (10,6 MB) se cargan en segundo plano justo después; la ficha y la sesión los esperan solo si la palabra es de HSK 4 a 6. Con la espera para todas, la primera sesión de HSK 1 tardaba más de 5 s en abrir en la E2E con cuatro navegadores a la vez (2026-12-02). **Medido el 2026-12-01:** con los trazos de los seis niveles al arrancar, la primera visita tardaba más de 3 s en mostrar la bienvenida en la E2E (RNF-03). El arranque se vuelve a medir al cerrar el sprint.
5. **APK.** Sin cambios: ya llevaba los seis niveles dentro (punto 5 del ADR-0037).

## Alternativas descartadas
- **Todo en la precaché, con audio.** Unos 62 MB en la primera visita; demasiado con datos móviles (el autor eligió dejar fuera el audio).
- **Disponibles sin guardar.** Que HSK 4 a 6 se guarde a medida que se usa. Sin conexión podrían faltar palabras o trazos, y el RNF-01 pide que lo estudiado funcione sin red.
- **Generarlos en la integración continua.** El repositorio queda ligero, pero el CI descarga unas 4 000 grabaciones la primera vez y depende de que GitHub responda (el autor eligió versionarlos).

## Consecuencias
- La primera visita a la PWA pasa de unos 9 MB a unos 26 MB. Se vuelve a medir HU-06 al cerrar el sprint.
- Se borran las pruebas de la descarga por nivel (`niveles.spec.ts`, `level-download`, `cache-levels`). Una E2E nueva comprueba que una palabra de HSK 6 se abre en el diccionario sin conexión, y que la precaché incluye `content/hsk6/caracteres.json` pero no `content/hsk6/audio/`.
- El ADR-0042 reemplaza el nivel de las palabras nuevas (punto 7 del ADR-0037).
