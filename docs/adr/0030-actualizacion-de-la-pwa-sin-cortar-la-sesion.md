# ADR-0030. Actualización de la PWA sin cortar la sesión

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 5)
- **Completa:** ADR-0014 (PWA con el paquete precacheado)
- **Origen:** pedido n.º 13 del autor (`docs/pendientes.md`); Wargo (2020), *Learning Progressive Web Apps*, caps. 3, 4 y 9

## Contexto
`vite.config.ts` usa `registerType: 'autoUpdate'`. Con esa opción, Workbox genera un service worker con `skipWaiting` y `clientsClaim`. Wargo (2020, cap. 3) describe el ciclo de vida: un service worker nuevo se instala, espera a que no quede ninguna página con el anterior y solo entonces se activa. Al activarse, Workbox borra el precaché viejo (`cleanupOutdatedCaches`). `skipWaiting` se salta la espera. El autor pidió verificar que una versión publicada a media sesión no corte la sesión ni pierda el repaso. Si los cortaba, había que pasar a `registerType: 'prompt'` con un aviso fuera de la sesión.

## Decisión
1. **Se mantiene `autoUpdate`.** `tests/e2e/actualizacion.spec.ts` publica una versión nueva a media sesión, entre el primer y el segundo trazo de una palabra, y comprueba cuatro cosas:
   - el service worker nuevo toma el control (`controllerchange`);
   - la página no se recarga;
   - la palabra se termina y su repaso se registra;
   - después, la aplicación abre sin conexión con el precaché de la versión nueva.

   Pasa en Chromium de escritorio, Pixel 7 y Firefox.
2. **Por qué no corta la sesión.** La aplicación lee el paquete de contenido y los trazos al arrancar (`src/main.ts`) y no carga módulos bajo demanda. La versión vieja sigue en la memoria de la página hasta la siguiente apertura, y la nueva rige desde ahí.
3. **No se importa `virtual:pwa-register`.** Con `autoUpdate`, ese módulo recarga la página en cuanto se activa la versión nueva, y eso sí cortaría la sesión. La E2E lo detectaría, porque comprueba que la página no se recargó.
4. **Cómo se simula la versión nueva.** Playwright no intercepta el script del service worker (`context.route` no lo ve), así que la compilación de las E2E deja en `dist/` una copia de `sw.js` con otra revisión de `index.html` (`scripts/e2e/version-nueva.mjs`). La prueba la registra para el mismo alcance. El navegador la trata como una versión nueva: la instala, la activa y limpia el precaché viejo. Es el mismo ciclo de una publicación real; solo cambia lo que lo dispara.

## Alternativas descartadas
- **`registerType: 'prompt'` con el aviso «Hay una versión nueva» en Inicio.** Era el plan B del pedido n.º 13, y solo hacía falta si `autoUpdate` cortaba la sesión. La E2E muestra que no la corta.
- **Interceptar `sw.js` con `context.route`.** Se probó y la ruta no recibe la petición del script del service worker, así que la prueba no publicaba nada.
- **Cambiar `dist/sw.js` durante la prueba.** Las E2E corren en paralelo, y las demás pruebas recibirían también la versión nueva.

## Consecuencias
- Si algún día la aplicación carga módulos bajo demanda (por ejemplo, el contenido de HSK 3.0 de la idea I-1), hay que repetir esta prueba: un módulo pedido después de la activación vendría de la versión nueva.
- La evidencia de instalabilidad (pedido n.º 15) y la prueba en Firefox para Android (pedido n.º 14) se documentan aparte, en `docs/mediciones/hu-06-instalacion.md`.
