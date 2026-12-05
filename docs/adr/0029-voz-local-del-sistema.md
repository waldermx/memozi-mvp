# ADR-0029. Pronunciación con una voz local del sistema

- **Estado:** Propuesta (implementada; espera la ratificación del autor); desde el [ADR-0036](0036-audio-grabado-de-audio-cmn.md) la voz del sistema es la alternativa cuando no hay grabación. Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 5)
- **Implementa:** HU-18 y RF-16 (Could)
- **Precisa:** RNF-05 y ADR-0009 (sin peticiones a terceros)

## Contexto
HU-18 pide que, si el dispositivo tiene una voz en chino, la ficha y el repaso ofrezcan un botón de audio, y que el botón no aparezca si no la tiene. La Web Speech API (`speechSynthesis`) expone las voces del sistema, pero no todas son locales: en Chrome de escritorio, las voces «Google 普通话» sintetizan en los servidores de Google (`localService === false`). Usarlas mandaría cada palabra a un tercero, contra RNF-05 y el ADR-0009. En Android, el motor de voz del sistema es local.

## Decisión
1. **Solo voces locales** (`pickChineseVoice` en `src/domain/speech.ts`):
   - Se usa la primera voz con `localService` en chino mandarín: primero `zh-CN` (o `cmn-Hans-CN`), después cualquier otra variante de mandarín.
   - Se aceptan las etiquetas con guion bajo (`zh_CN`), como las de Android.
   - Se excluye el cantonés (`zh-HK`, `yue`), porque el pinyin es del mandarín.
   - Sin una voz que cumpla, no hay botón.
2. **Dónde aparece el botón:**
   - En la ficha, como botón de ícono en la barra superior («Escuchar la pronunciación»), como en Penpot.
   - En la sesión, como herramienta «Audio» del lienzo (`canvasTools` con `audio: true`), en todas las etapas. En el repaso, el pinyin ya está a la vista (HU-04), así que oírlo no revela nada nuevo y no cuenta como pista.
3. **Ajuste Audio** (ADR-0028). Activado por defecto. Si se desactiva, el botón desaparece aunque haya voz, y el interruptor solo se muestra si hay voz.
4. **Adaptador.** `src/ui/voz.ts` envuelve `speechSynthesis`. Las voces llegan de forma asíncrona (`voiceschanged`), así que la disponibilidad se consulta al pintar cada pantalla. Cada pronunciación cancela la anterior y se habla un poco más lento (0,8).

## Alternativas descartadas
- **Cualquier voz en chino, también las de red.** Envía el texto a Google; incumple RNF-05.
- **Audio grabado en el paquete de contenido.** No hay una fuente con licencia abierta fijada para las 595 palabras (ADR-0013), y es un Could.
- **Mostrar el botón desactivado si no hay voz.** HU-18 pide que no aparezca.

## Consecuencias
- En Chrome de escritorio sin voces locales en chino (lo común en Linux y en Windows sin el paquete de idioma), el botón no aparece. En Android sí aparece.
- Las E2E sustituyen `speechSynthesis` con un doble (una voz local, una de red o ninguna), así que no dependen de las voces de la máquina.
