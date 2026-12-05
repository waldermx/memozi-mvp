# ADR-0033. APK con Capacitor: lo que cambia dentro de la WebView

- **Estado:** Propuesta (implementada; espera la ratificación del autor), salvo lo que el autor ya eligió: el identificador, la firma con una llave real fuera del repositorio y Capacitor sin Ionic (ADR-0020). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-01 (sprint 6)
- **Implementa:** HU-13 y RNF-08
- **Completa:** ADR-0002 (tecnologías web y Capacitor), ADR-0014 (PWA precacheada) y el pedido n.º 12 (confirmar al salir)

## Contexto
HU-13 pide un APK firmado, generado con Capacitor desde el mismo código, que pase la prueba de humo en un teléfono físico. El 2026-12-01 se instaló un APK de depuración en el teléfono del autor (Xiaomi 2412DPC0AG, Android 16, WebView 157) y se revisó por depuración remota (`docs/mediciones/hu-13-apk.md`):

| Revisión | Resultado |
|---|---|
| Arranque, contenido, IndexedDB y Hanzi Writer | Funcionan; sin errores de consola ni violaciones de la CSP con el origen `https://localhost` |
| Service worker | Se registraba también dentro del APK |
| Botón Atrás del sistema | Cerraba la app a media sesión sin pedir confirmación (también le pasaría a la PWA instalada) |
| Exportar el respaldo | No guarda nada ni avisa, pero anota la fecha del último respaldo |
| Importar el respaldo | Abre el selector de documentos de Android y funciona |
| Voz (`speechSynthesis`) | No existe en la WebView |
| Compartir (`navigator.share`) | No existe en la WebView |

## Decisión
1. **Capacitor 9 sin Ionic** (MIT). El proyecto de Android vive en `android/` y se versiona; los archivos web se copian con `npx cap sync` y git los ignora.
   - Identificador `com.gotreowen.memozi`, elegido por el autor. No se puede cambiar después de publicar.
   - `minSdk` 26 (Android 8) y `targetSdk` 37, los de la plantilla de Capacitor 9. Requiere JDK 21.
2. **Sin service worker dentro del APK** (`registrarServiceWorker` en `src/ui/plataforma.ts`). Los archivos ya están en el dispositivo, y la caché del service worker podría servir la versión anterior después de actualizar el APK. Como el registro deja de inyectarse, la configuración de Workbox declara `skipWaiting` y `clientsClaim`: sin el registro inyectado, vite-plugin-pwa deja de poner `clientsClaim`, y el ADR-0030 depende de los dos.
3. **El Atrás del sistema hace lo que la X o «Volver» de la pantalla** (`src/ui/atras.ts`):
   - en la sesión pregunta antes de salir (pedido n.º 12);
   - con un diálogo abierto, lo cierra como Escape;
   - en la ficha, Ajustes, Acerca de y la bienvenida vuelve a la pantalla anterior, y desde otra pestaña vuelve a Inicio;
   - solo sale de la app desde Inicio o la primera pantalla de la bienvenida.

   En el APK se escucha `backButton` de `@capacitor/app` (MIT). En la PWA, Atrás llega como `popstate`: se deja una entrada propia en el historial después del primer toque o tecla, porque Chrome y Firefox se saltan al volver las entradas con las que el usuario no interactuó.
4. **Respaldo y voz en el APK.** La WebView ignora `<a download>`. Exportar e importar usan un plugin propio, `GuardarArchivo` (`android/app/src/main/java/com/gotreowen/memozi/GuardarArchivoPlugin.java`), con el selector de documentos de Android (Storage Access Framework):
   - **Exportar** abre «Guardar como» (`ACTION_CREATE_DOCUMENT`), escribe el archivo donde el usuario elige y solo entonces anota la fecha del respaldo.
   - **Importar** abre «Abrir» (`ACTION_OPEN_DOCUMENT`) y lee el archivo en Java. Con el campo de archivo, la WebView entregaba con tamaño 0 un respaldo recién guardado en Descargas (visto en el teléfono, pedido n.º 34).
   - No pide permisos de almacenamiento: el sistema da acceso solo al archivo elegido.
   - Se probó primero con Filesystem y Share de Capacitor (escribir en la caché y abrir el menú de compartir), pero el archivo no quedaba en un sitio predecible y después «Importar» no lo encontraba. El autor eligió el selector de carpeta (2026-12-01).
   - La voz necesita audio propio (decisión del autor, pedido n.º 32: grabaciones de audio-cmn, sprint 7).
5. **Firma.** La llave de publicación vive fuera del repositorio, en `~/.config/memozi/`, con permiso 600. El autor guarda la contraseña y la copia de seguridad. Gradle lee la ruta y las contraseñas de variables de entorno, y sin ellas firma solo la versión de depuración.
6. **Compilación en la PC de casa** (i5-6500), con el SDK en `~/Android/Sdk`. La laptop de desarrollo solo instala el APK por USB.

## Alternativas descartadas
- **Ionic** (ADR-0020).
- **Una Trusted Web Activity (Bubblewrap).** Abre la PWA en Chrome, que sí tiene voz y Web Share, pero depende de que el teléfono tenga Chrome, y la especificación pide Capacitor (HU-13, ADR-0002).
- **Dejar el service worker en el APK.** No aporta nada sin conexión, porque los archivos ya son locales, y agrega el riesgo de servir una versión vieja.
- **Atrapar Atrás con una entrada del historial apilada al arrancar.** Firefox se la saltaba y Atrás salía de la app (`atras.spec.ts`).

## Consecuencias
- La prueba de humo del APK, la medición de la latencia y la revisión con TalkBack se hacen en el teléfono del autor, que es de gama media-alta: la gama baja se aproxima frenando la CPU (decisión del autor; RNF-02 y RNF-03).
- `atras.spec.ts`, `atras.test.ts` y `plataforma.test.ts` prueban las reglas 2 y 3 en el navegador; en el APK se comprueban a mano en el teléfono.
