# MemoZi 0.1.0-alpha.1 (2026-12-05)

Primera versión alpha de MemoZi: práctica de escritura de caracteres chinos de HSK 1 a 6 con repetición espaciada (FSRS), como PWA y como APK de Android. Funciona sin cuenta, sin servidor y sin conexión después de la primera carga. Junta los sprints 1 a 8; el detalle está en `CHANGELOG.md` y en `docs/sprints/`.

«Alpha» quiere decir que el recorrido completo funciona y está probado, pero que el contenido escrito con IA no tiene revisión humana, no hay sitio de descarga ni tienda, y quedan mediciones y decisiones abiertas (ver «Limitaciones conocidas»).

## Qué incluye
- **Contenido:** HSK 1 a 6 (lista HSK 2.0 de 2010), 4 993 palabras y 2 632 caracteres distintos en 146 lecciones por tema, integrados desde la instalación (ADR-0041, contenido 1.2.1). Grabaciones libres de audio-cmn para 4 483 palabras; la voz del sistema queda como alternativa (ADR-0036).
- **Escritura:** cada palabra nueva pasa por presentación, trazos guía, contorno y lienzo en blanco; los repasos se escriben de memoria. Herramientas del lienzo: Ver trazos, Pista, Diccionario, Audio y «No me lo sé».
- **Calificación y repetición:** la nota sale del trazo, en cuatro niveles (ADR-0023), y alimenta FSRS-6 con retención objetivo de 0,85 (ADR-0045). Los repasos son inmutables y la tarjeta se recalcula a partir de ellos (ADR-0004).
- **Pantallas:** primer uso guiado, Inicio, sesión, resumen, Diccionario con ficha (radical, significado y origen de cada carácter), Avances al estilo de las estadísticas de Anki, Cuenta, Ajustes y «Acerca de y licencias».
- **Apariencia:** tres temas (Calma, Pop y Té) en modo claro, oscuro o del sistema, con contraste AA, tres tamaños de texto y «Reducir movimiento».
- **Respaldo:** exportar e importar un archivo JSON (formato 4), validado antes de escribir y en una sola transacción. En el APK, con «Guardar como» y «Abrir» de Android.
- **Privacidad:** sin cuenta, sin analítica y sin servidor; en el APK, la copia automática de Android está desactivada (`docs/privacidad.md`).
- **Plan de pago:** no hay. La Cuenta ya no anuncia un plan «Pro»; queda como trabajo futuro condicionado a la adopción (ADR-0053).

## Verificación
Al cerrar el sprint 8 (`docs/sprints/sprint-8.md`, PC de casa): `npm run ci` pasa con 629 pruebas unitarias y de integración, cobertura del núcleo de 97,88 % en líneas (umbral 90 %) y 322 E2E en tres perfiles (Chromium de escritorio, Pixel 7 emulado y Firefox), sin fallas. La verificación de esta versión, con las pruebas nuevas de la Cuenta y de la versión, está al final de este documento.

## Limitaciones conocidas
1. **Contenido escrito con IA, sin revisión humana** (ADR-0051, pendiente n.º 38): las definiciones de HSK 2 a 6, el significado de cada carácter y de cada radical, el origen de los caracteres, los títulos de las lecciones de HSK 5 y 6 y la lección de las palabras que no siguen al libro. La ficha lo marca. En una muestra se encontraron cinco errores (子, 菜, 北, 车 y el origen de 墨), corregidos a mano en el sprint 8; el resto puede tener errores parecidos. Las glosas de HSK 1 son traducción propia.
2. **El APK usa el ícono por omisión de Capacitor** (una X azul sobre rejilla), no el de MemoZi. La PWA sí usa el ícono de MemoZi.
3. **RNF-03 (arranque) no está medido con HSK 1 a 6** (pendiente n.º 46). La medición del sprint 6 (APK en el POCO X7 Pro, de 0,5 a 0,9 s) es anterior a HSK 4 a 6. Al abrir, la app lee unos 4,2 MB de JSON antes de quitar «Cargando…», y la PWA precachea unos 21 MB. Tampoco se ha medido un teléfono de gama baja (RNF-02 se midió en uno de gama media alta con la CPU frenada).
4. **ADR por ratificar:** 0011, 0018, 0021, 0022, 0029 a 0033, 0035, 0046, 0047, 0049, 0051 y 0052 están en «Propuesta (implementada)»; el código los sigue, pero el autor no los ha aceptado. El 0036 espera la escucha del autor y el 0038 la muestra del asesor de contenido.
5. **HU-17 pendiente:** no hay sitio de descarga ni dominio, así que `frame-ancestors` no va como cabecera HTTP (pendiente n.º 42). Tampoco hay tienda.
6. **Pruebas en el teléfono que faltan** (pendiente n.º 43): importar con el selector del APK, salir desde el cierre de la palabra y modo avión con la PWA instalada.
7. **Otras:** 510 palabras no tienen grabación; la regla de cuatro notas tiene una pregunta abierta (ADR-0023); no hay diseños de tableta ni escritorio (ADR-0040, reservado); Firefox de escritorio no instala PWAs (funciona como sitio).

## Cómo probar la PWA
Requiere Node.js 24 o superior (ver `README.md`).

```bash
npm ci
npm run build      # genera la PWA en dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

1. Abrir `http://localhost:4173` en Chrome o Edge. El primer uso ofrece instalarla al final; si no aparece el aviso, instalar desde el menú del navegador (opción «Instalar» o «Agregar a la pantalla principal»).
2. Para probar sin conexión: con la app abierta una vez, desconectar la red (o marcar «Sin conexión» en DevTools → Aplicación → Service workers) y recargar.
3. Para un teléfono hace falta HTTPS (los navegadores solo instalan PWAs desde `localhost` o un origen seguro); sin sitio de descarga (HU-17), lo más directo es el APK.

## Cómo compilar el APK
Requiere JDK 21 y el SDK de Android (`ANDROID_HOME`), como dice el `README.md` y `docs/mediciones/hu-13-apk.md`.

```bash
npm ci
npm run apk:debug     # android/app/build/outputs/apk/debug/app-debug.apk (com.gotreowen.memozi.depuracion)
npm run apk:release   # android/app/build/outputs/apk/release/
```

- La versión del APK (`versionName`) sale de `package.json`: `0.1.0-alpha.1`, con el sufijo `-depuracion` en la de depuración. `versionCode` sigue en 1.
- La llave de publicación no está en el repositorio. `apk:release` firma solo si existen `MEMOZI_KEYSTORE`, `MEMOZI_KEYSTORE_PASSWORD`, `MEMOZI_KEY_ALIAS` y `MEMOZI_KEY_PASSWORD`; sin ellas el APK sale sin firmar y Android no lo instala hasta firmarlo.
- La de depuración convive en el teléfono con la de publicación, sin borrar sus datos. Se instala con `adb install android/app/build/outputs/apk/debug/app-debug.apk`.
