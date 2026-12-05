# ADR-0046. Palabras conocidas y ficha durante el estudio

- **Estado:** Propuesta (implementada; espera la ratificación del autor); sprint 7. Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-02; pasada a la plantilla el 2026-12-03 (H-11 de la revisión)
- **Revisa:** ADR-0016 (formato del respaldo), ADR-0023 (calificación), ADR-0026 (cupo diario), ADR-0031 (racha), ADR-0043 (ficha y ventana de trazos)
- **Relacionada con:** HU-04 (calificación) y HU-12 (respaldo) de la especificación

## Contexto
Quien ya sabe escribir una palabra nueva solo podía pasarla recorriendo las tres etapas de aprendizaje (ADR-0024). Durante el sprint 7 se agregaron, además, la ficha completa durante el ejercicio, el audio al mostrar la palabra y una cuadrícula más visible.

Marcar una palabra como conocida tiene que sobrevivir a un respaldo (HU-12) y a un recálculo de las tarjetas (ADR-0004 y ADR-0045). Por eso no basta con crear la tarjeta: hace falta un evento en el registro de repasos.

## Decisión
1. **«Ya me lo sé».** En la presentación de una palabra nueva, el botón «Ya me lo sé» pide confirmación («¿Ya te sabes esta palabra?»). Al aceptar, se omiten las etapas de aprendizaje y FSRS programa la palabra con la calificación `easy` (`markKnownWord` en `src/application/study.ts`).
2. **Evento propio.** Se registra un repaso con `origen: 'omitida'`, sin errores ni duración. Ese evento reconstruye la tarjeta al importar o al recalcular. No cuenta como acierto, actividad, racha, tiempo de estudio ni palabra empezada en el cupo diario.
3. **Respaldo en formato 4.**
   - El formato pasa a la versión 4 y se siguen leyendo la 1 y la 2. Una versión anterior de la app no puede importar la 4.
   - La 3 queda reservada sin uso: el ADR-0023 revisado la anunció, pero ninguna compilación la produjo.
   - Desde la revisión del 2026-12-03 (H-10), la 4 también lleva las palabras agregadas (`addedWords`, ADR-0032) y las etapas de las palabras nuevas (`learningStages`, ADR-0034). Un archivo 4 sin esos campos se lee con las listas vacías.
4. **Ficha durante el estudio.**
   - La ficha que se abre desde el ejercicio incluye los datos de los caracteres, el radical y el «Origen» (ADR-0039 y ADR-0048).
   - «Ver trazos» va debajo de esos datos y abre una ventana con la animación y los cuadros del orden. Los cuadros ya no están fijos en la ficha ni en la presentación.
   - La presentación muestra el radical y el origen y anima el carácter, salvo con movimiento reducido. La herramienta «Ver trazos» del lienzo se conserva en las etapas de aprendizaje.
5. **Audio y cuadrícula.**
   - Al mostrarse una palabra en la sesión, se intenta reproducir su audio si el ajuste está activo y hay grabación o voz. El navegador puede impedir la reproducción automática.
   - El lienzo usa la cuadrícula 田 de cuatro cuadrantes, más visible.
6. **Calificación.** El mensaje al terminar muestra solo la nota: «Excelente», «Bien», «Difícil» u «Otra vez» (ADR-0023 revisado).

## Alternativas descartadas
- **Crear la tarjeta sin evento.** Se perdería al importar un respaldo o al recalcular con otra versión del planificador.
- **Contar la palabra conocida como un acierto escrito.** Inflaría la retención y la racha con algo que no se escribió.
- **Un estado «suspendida» en lugar de programarla.** La Tabla 9 de la tesis lo menciona como trabajo del diccionario; aquí la palabra sí debe volver en un repaso.

## Consecuencias
- El registro distingue lo que se escribió de lo que solo se declaró sabido.
- El campo se llama `origen` y su valor `'omitida'`, en español, a diferencia del resto del modelo. Renombrarlo cambiaría los datos guardados y el formato del respaldo, así que queda en `docs/pendientes.md` (H-19).
- **[Autor]:** la tesis no menciona «Ya me lo sé» ni «No me lo sé» (ADR-0044). Hay que agregarlos a la Tabla 9 o quitarlos de la demo.
- **Pruebas:** `tests/unit/application/study.test.ts` (`markKnownWord`), `tests/unit/domain/backup.test.ts` (formato 4), `tests/unit/domain/progress-stats.test.ts` (las omitidas no cuentan) y `tests/e2e/sesion.spec.ts`.
- **Verificación:** las pruebas E2E del cierre se corrieron en la PC de casa (ver `docs/sprints/sprint-7.md`). Falta comprobar en un teléfono físico el audio automático, la cuadrícula y los diálogos.
