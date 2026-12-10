# ADR-0054. Logotipo definitivo: MEMO y el carácter 记 que también se lee «Zi»

- **Estado:** Aceptada
- **Fecha:** 2026-12-09
- **Precisa:** ADR-0014 (PWA con paquete precacheado) y ADR-0033 (APK con Capacitor), que usaban íconos provisionales

## Contexto
Hasta ahora la app llevaba un ícono provisional en la PWA (el carácter 记 en rojo y verde, `public/icono.svg`) y, en el APK, el ícono por omisión de Capacitor (`docs/release-0.1.0-alpha.1.md`). El autor eligió el logotipo definitivo el 2026-12-09: un cuadrado de fondo rojo bermellón (`#AC2F2B`) con «MEMO» en dos renglones (ME / MO), en naranja con tramado de puntos, y a su derecha el carácter 记 (jì, «recordar») en crema (`#EED8A9`) con sombra roja oscura en 3D. El carácter está dibujado de modo que también se lee «Zi»; así, el nombre MemoZi, que en español suena «memo sí», une el significado del carácter con la lectura del nombre. El archivo fuente es `design/logo-final/memozi-logo.png` (1280 × 1280).

## Decisión
1. **El logotipo es un mapa de bits** y no se vectoriza. `design/logo-final/memozi-logo.png` es la fuente; `design/logo-final/generar.sh` produce todos los tamaños con ImageMagick y se puede volver a correr.
2. **PWA:** `icono-192.png` y `icono-512.png` llevan el logo a sangre (propósito «any»); `icono-maskable-512.png` lo reduce hasta que su punto más lejano cae dentro del círculo de zona segura (80 % del lado) sobre el mismo rojo. Además, `apple-touch-icon.png` (180 px), `favicon-32.png` e `icono.svg`, un SVG que incrusta el PNG.
3. **Colores del manifiesto:** `background_color` pasa a `#AC2F2B`, para que la pantalla de arranque se funda con el ícono sin borde. `theme_color` (y la metaetiqueta de `index.html`) sigue en `#F2EDE3`: la interfaz es crema u oscura según el tema y una barra roja fija chocaría con ambos.
4. **Android:** íconos de lanzador cuadrado y redondo, primer plano del ícono adaptable con el logo reducido para que su punto más lejano quede dentro del círculo de 66 dp, fondo adaptable de color liso `#AC2F2B` y pantallas de arranque con el logo centrado (la mitad del lado corto) sobre ese rojo.
5. **Interfaz:** «Acerca de y licencias» muestra el logotipo (WebP de 256 y 512 px, texto alternativo «MemoZi») con una explicación de dos frases de cómo se lee (`es.acerca.logoTexto`). El sello 记 de `src/ui/componentes` y la estampa 新字 siguen siendo motivos de la interfaz, no la marca.

## Alternativas descartadas
- **Vectorizar el logo.** El tramado de puntos y las sombras no sobreviven a un trazado automático sin perder el dibujo del autor.
- **`theme_color` rojo.** La barra del sistema quedaría roja sobre una interfaz crema (o sobre los temas oscuros), con iconos del sistema ilegibles en alguno de los dos.
- **Poner el logo en la barra superior de cada pantalla.** El diseño de Penpot no lo prevé y obligaría a repasar la Figura 1 y las pruebas de las barras; queda como decisión aparte.

## Consecuencias
- Íconos regenerados: PWA, favicon, iOS y todos los recursos de Android (`mipmap-*`, `drawable*/splash.png`, `ic_launcher_background`). El APK deja de usar el ícono por omisión de Capacitor en cuanto se vuelva a compilar.
- El logo es un mapa de bits: ampliarlo por encima de 1280 px pierde nitidez. Si el autor entrega una versión vectorial, solo hay que reemplazar el PNG y correr `generar.sh`.
- El carácter 记 ya no es el isotipo único: es una parte del logotipo, y el nombre se lee junto con las letras MEMO.
- `public/` suma unos 0,6 MB de imágenes que van a la precaché (se agregó `webp` a `globPatterns`).
- `tests/integration/logotipo.test.ts` vigila los tamaños de los íconos, el manifiesto, el fondo de Android y la existencia del script; `tests/unit/ui/acerca.test.ts` vigila el logo y su explicación en la interfaz.
- Pendiente de verificar en un teléfono: cómo recorta el ícono adaptable cada fabricante y la pantalla de arranque del APK compilado.
