# HU-06. Evidencia de instalabilidad de la PWA

- **Origen:** pedidos n.º 14 y 15 del autor (`docs/pendientes.md`); HU-06, RF-07, RNF-08; Wargo (2020), *Learning Progressive Web Apps*, caps. 2 y 8.
- **Fecha:** 2026-11-30 (sprint 5).

## Por qué no hay una auditoría PWA de Lighthouse
Wargo (2020, cap. 8) audita la PWA con la categoría «Progressive Web App» de Lighthouse. Lighthouse quitó esa categoría en la versión 12 (Chrome 126, 2024) y remite al panel Aplicación de DevTools, que muestra los errores de instalabilidad. Por eso la evidencia se arma con tres piezas:

| Pieza | Qué demuestra | Dónde | Estado |
|---|---|---|---|
| 1. E2E de criterios de instalación | Chromium no informa ningún error de instalabilidad (`Page.getInstallabilityErrors` vacío) ni del manifiesto (`Page.getAppManifest` sin errores), en escritorio y en el perfil Pixel 7 | `tests/e2e/sin-conexion.spec.ts`, «la PWA cumple los criterios de instalación de Chromium» | En verde en cada corrida de las E2E |
| 2. Aviso de instalación propio | El aviso del navegador se guarda desde el arranque y se ofrece al final del primer uso (Figura 2); sin aviso, se explica cómo instalar desde el menú | `tests/e2e/primer-uso.spec.ts`, `tests/unit/ui/instalacion.test.ts` | En verde (sprint 5) |
| 3. Captura de DevTools y Lighthouse de rendimiento y accesibilidad | Lo mismo que la pieza 1, visto por una persona, más las métricas de carga | Este documento, sección «Pasos manuales» | Pendiente del autor (ver abajo) |

Las piezas 1 y 2 son automáticas y no dependen de nadie. La 3 es la evidencia visual para la tesis. Este sprint no pudo correr Lighthouse de forma automática: el entorno del asistente no tenía permiso para descargarlo y lanzar Chrome en la PC de casa, así que queda como paso manual.

## Pasos manuales (autor)
1. Compilar y servir: `npm run build && npx vite preview --port 4173`.
2. Abrir `http://localhost:4173` en Chrome y, en DevTools, ir a **Aplicación → Manifiesto**. Capturar la sección «Instalabilidad» sin errores y guardar la imagen en `docs/mediciones/img/hu-06-devtools.png`.
3. En **Aplicación → Service workers**, comprobar que `sw.js` está activo. Marcar «Sin conexión» y recargar: la app abre.
4. En **Lighthouse**, elegir el modo Navegación y el dispositivo Móvil, con las categorías Rendimiento, Accesibilidad y Prácticas recomendadas. Guardar el informe como `docs/mediciones/hu-06-lighthouse.html` y anotar aquí las cifras.

| Medición | Resultado | Fecha |
|---|---|---|
| Instalabilidad en DevTools | | |
| Lighthouse: rendimiento | | |
| Lighthouse: accesibilidad | | |
| Lighthouse: prácticas recomendadas | | |

## Firefox (pedido n.º 14)
- **Firefox de escritorio** no instala PWAs a partir del manifiesto: sus «aplicaciones web» fijan una pestaña en la barra de tareas, solo en Windows. Ahí MemoZi funciona como sitio, también sin conexión: las E2E corren en `firefox-escritorio`, incluida `actualizacion.spec.ts`.
- **Firefox para Android** sí instala desde el manifiesto. Se prueba a mano en el teléfono en el sprint 6, junto con la prueba de humo (Tabla 15, criterio 1).
- Por eso se propone reescribir RNF-08 (propuesta n.º 21): «Instalable en Chrome (Android y computadora) y en Firefox para Android. En Firefox de escritorio funciona como sitio, sin conexión». La tesis ya se corrigió igual (Word, 2026-11-30).

## Referencias
- Wargo, J. M. (2020). *Learning progressive web apps*. Addison-Wesley Professional.
