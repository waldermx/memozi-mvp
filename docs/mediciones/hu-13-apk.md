# HU-13. APK con Capacitor en el teléfono

**Criterio (HU-13, Tabla 15, criterio 1):** el APK firmado se genera con Capacitor desde el mismo código y pasa la prueba de humo en un teléfono físico.

## Equipo
- **Teléfono:** Xiaomi 2412DPC0AG (Android 16, API 36), arm64-v8a, 8 núcleos y 12 GB de RAM; WebView de Android 157.0.8103.50. Es el teléfono del autor, de gama media-alta, no el «de gama baja de referencia» de RNF-02 y RNF-03. Por decisión del autor, la gama baja se aproxima frenando la CPU (×4 y ×6) desde las herramientas de desarrollo.
- **Configuración del teléfono:** letra del sistema al 130 % (`font_scale` 1.3), que la WebView aplica a todos los tamaños de letra.
- **Compilación:** PC de casa (i5-6500), openSUSE Tumbleweed, OpenJDK 21.0.13, SDK de Android con las build-tools 37.0.0 y la plataforma 37, Gradle 9.8.2 (el wrapper de Capacitor 9). La primera compilación de depuración tardó 3,2 min, incluida la descarga de Gradle.
- **Instalación y revisión:** por USB desde la laptop de desarrollo, con `adb install` y depuración remota de la WebView (`adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>` y Playwright `connectOverCDP`).

## Prueba rápida del APK de depuración (2026-12-01)

| Revisión | Resultado | Qué se hizo |
|---|---|---|
| Arranque en frío (`am start -W`) | 0,73 s hasta la actividad; la vista se pinta 0,3 s después de recargar | — |
| Consola y CSP | Sin errores ni violaciones con el origen `https://localhost` | — |
| Contenido, IndexedDB y Hanzi Writer | Funcionan | — |
| Service worker | Se registraba dentro del APK | Ya no se registra (ADR-0033, `1756b18`) |
| Atrás del sistema | Cerraba la app a media sesión sin confirmar | Hace lo que la X o «Volver» (ADR-0033, `1756b18`) |
| Exportar el respaldo | No guarda nada y no avisa, pero anota la fecha del último respaldo | Fase 3 del sprint: plugins Filesystem y Share (HU-12) |
| Importar el respaldo | Abre el selector de documentos de Android | — |
| Voz (`speechSynthesis`) | No existe en la WebView | Audio propio (ADR-0029, fase 4) |
| Compartir (`navigator.share`) | No existe en la WebView | Plugin Share (fase 3) |
| Salir a media sesión | No se guardaba la etapa de las palabras nuevas (pedido n.º 29) | ADR-0034 (`0077da3`) |
| Letra del sistema al 130 % | Etiquetas de la barra inferior encimadas, consigna de varios caracteres partida en líneas, barra superior fuera de la vista y la página estirada al pasar del borde (pedidos n.º 26, 27 y 30) | `barras.spec.ts` |

## Pendiente
- Prueba de humo del APK firmado de publicación, con el recorrido completo en modo avión.
- Latencia del trazo (RNF-02) y respuesta de la interfaz (RNF-03), con y sin freno de CPU.
- TalkBack (RNF-04) y Firefox para Android (RNF-08).
