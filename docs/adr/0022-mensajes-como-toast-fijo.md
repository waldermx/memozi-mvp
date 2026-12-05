# ADR-0022. Mensajes como toast fijo, fuera del flujo de la pantalla

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 3)

## Contexto
Penpot resuelve los avisos con el componente «Aviso y banner»: una franja en línea dentro de la pantalla, con ícono de alerta. Sirve para el recordatorio de respaldo, que es permanente, pero no para los mensajes que aparecen por un instante.

Los tres mensajes que el producto necesita hasta ahora se pintaban en línea y cada uno a su manera:
- «Ese trazo no coincide. Inténtalo otra vez.» bajo el lienzo (`mz-aviso`), entre la consigna y el lienzo.
- «Cambio guardado. Se aplica a la siguiente sesión.» en un `<p class="estado" role="status">` al final de Ajustes.
- Los mensajes de respaldo («Respaldo exportado», «El archivo no es un respaldo de MemoZi o está dañado…») en un `<p role="status">` al final de Respaldo, más un `<p class="aviso-ambar">` con el emoji ⚠.

Tres consecuencias malas:
1. **Mueven el diseño.** El aviso del lienzo empuja la cuadrícula hacia abajo justo cuando el dedo está trazando, y el botón «Ver trazos» cambia de sitio en el momento en que más se necesita.
2. **Hay varias regiones vivas.** Con dos `role="status"` en la misma pantalla el lector de pantalla puede anunciar dos veces o perder el mensaje, y no hay un lugar predecible donde oírlo (RNF-04).
3. **Se duplican estilos.** Emoji, ámbar y bordes distintos para el mismo tipo de mensaje.

El autor pidió mensajes como *toast*: fijos abajo al centro, opacos, sin mover el diseño.

## Decisión
1. **Una sola región** `role="status"`, creada una vez al arrancar (`montarMensajes` en `src/ui/mensajes.ts`), como hermana de `#app` y no dentro: `#app` se repinta entero en cada pantalla y la región sobreviviría mal. Los mensajes **solo cambian su texto**; nunca se crea ni se quita la región.
2. **Fija abajo al centro**, opaca y con `pointer-events: none` para que no bloquee un toque aunque pase por encima de un control. Su posición cambia según el tipo de pantalla (`data-vista`): justo encima de la barra inferior en las pantallas con barra, y en la sesión **medida contra la fila de herramientas** (`apartarDe`): un hueco fijo no sirve porque, cuando el marco es más alto que la pantalla (portátil de 720 px, móvil pequeño), las herramientas quedan al ras del borde o bajo el pliegue; en ese caso el mensaje baja al borde, donde no hay nada que tapar.
3. **Vacía no se dibuja** (`:empty { display: none }`): en el árbol de accesibilidad no existe hasta que hay algo que anunciar.
4. **Ciclo de vida del texto:**
   - Los avisos que dependen de un estado (el trazo equivocado) duran mientras dure ese estado: aparecen con el error y se retiran con el siguiente acierto o al deshacer.
   - Las confirmaciones («Cambio guardado», «Respaldo importado») viven 6 s.
   - Los errores (el archivo de respaldo dañado) **no caducan**: se quedan hasta la siguiente acción o pantalla (WCAG 2.2.1, tiempo ajustable).
   - Cada pantalla nueva lo limpia al pintarse.
5. **Dos tonos.** Un *aviso* (trazo equivocado, respaldo dañado) usa los colores de error del tema (`--mz-error-bg` con borde `--mz-error`) y el ícono de alerta, igual que «Aviso y banner»: HU-02 pide un aviso ámbar y la guía de estilo prohíbe el rojo. Una *confirmación* va en `--mz-surface` con borde `--mz-control` y sin ícono. El ícono y el texto se crean con la región; cada mensaje solo cambia el texto y el atributo `data-tono`.
6. **No se repite el mismo texto.** Escribir dos veces la misma cadena lo anunciaría dos veces sin motivo; la región lo ignora.
7. **El recordatorio de respaldo sigue en línea**, como pide Penpot: es un aviso permanente, no un mensaje. Se pinta con el componente `aviso()` (ícono de alerta en vez del emoji ⚠).

## Alternativas descartadas
- **Mantener los avisos en línea (Penpot).** Es la causa del problema 1: el diseño se mueve al aparecer y desaparecer el mensaje, en mitad de un trazo.
- **Crear una región `role="status"` por mensaje y destruirla después.** El lector de pantalla solo anuncia cambios en una región que ya estaba viva; una región nueva con texto suele pasar en silencio, y deja varias regiones a la vez.
- **Toast neutro también para los avisos.** La primera versión del toast perdió el ámbar y el ícono; el trazo equivocado dejaba de distinguirse de una confirmación, contra HU-02.
- **Toast translúcido o con `backdrop-filter`.** El lienzo se lee a través del mensaje y el contraste del texto depende de lo que haya debajo.
- **Toast con temporizador también para el trazo equivocado.** El error se va antes de que el estudiante lo lea si vuelve a trazar rápido; atado al estado, dura lo que dura el error.

## Consecuencias
- Se aparta de la Penpot, que no tiene componente de mensaje: hay que agregarlo al archivo de diseño (registrado como cambio propuesto, junto a los del sprint 3).
- Las tres pantallas con mensajes comparten una sola implementación y una sola prueba unitaria; el aviso ámbar en línea queda solo para el recordatorio de respaldo.
- `trazoView` deja de pintar el aviso; el callback `rotulo({ pista })` se retiró en el sprint 7, cuando también se quitó el aviso de texto de la pista. `ajustesView` y `respaldoView` dejan de tener su propio `role="status"`.
- **Hueco fijo medido a ojo respecto al borde de la pantalla.** Con la barra de herramientas a 94 px y 6 rem de relleno, cualquier valor dejaba el mensaje a media pantalla en los tamaños en que el marco desborda el viewport; la medición se adapta sin números nuevos.
- Las E2E comprueban que hay una sola región `role="status"` para mensajes, que es `position: fixed`, que no tapa la barra inferior y que el lienzo no se mueve al aparecer. Una prueba recorre además nueve tamaños de pantalla típicos (320×568 a 1920×1080) y verifica que el mensaje quepa, quede centrado, no se corte y no tape la barra ni las herramientas.
- En pantallas cortas el mensaje podía tapar el rótulo de la etapa mientras duraba (las herramientas y el rótulo viven en la misma franja); desde el sprint 7 el repaso de memoria no tiene rótulo y la pista no tiene aviso de texto.
