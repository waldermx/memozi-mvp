# ADR-0047. Disponibilidad de los repasos por día local

- **Estado:** Propuesta (implementada; espera la ratificación del autor); sprint 7. Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-02; pasada a la plantilla el 2026-12-03 (H-11 de la revisión)
- **Sustituye en parte:** ADR-0017 (la excepción de minutos de las etapas de aprendizaje y reaprendizaje)
- **Implementa:** RF-02 y HU-03 de la especificación

## Contexto
El ADR-0017 hizo que la etapa de repaso venza durante todo su día local, pero dejó la hora exacta en las etapas de aprendizaje y reaprendizaje de FSRS, que son de minutos. En la práctica, una palabra terminada volvía a aparecer en Inicio a los pocos minutos: «Todo al día» duraba poco y el estudiante abría otra sesión con lo mismo que acababa de escribir.

## Decisión
1. **Un día por palabra.** Una palabra repasada o marcada como conocida (ADR-0046) no vuelve a estar disponible hasta el inicio del día local siguiente.
2. **Excepción: «otra vez».** «Otra vez» sigue repitiéndose dentro de la sesión activa. Si la sesión se interrumpe, la palabra cuyo último intento fue «otra vez» queda pendiente hasta aprobarse (`pendingRetries` en `src/domain/queue.ts`, con el orden de `compareReviews`).
3. **Sin tocar FSRS.** No se modifican las tarjetas ni los repasos. La fecha disponible es el máximo entre el vencimiento de FSRS y el inicio del día posterior al último repaso, salvo en la excepción de «otra vez» (`availableAtMs`). La regla también corrige las tarjetas ya guardadas, sin migración.
4. **Una sola regla para todo.** La cola, la ficha, Inicio, Avances y la previsión usan la misma fecha disponible. Los vencimientos de cualquier etapa están disponibles desde el inicio de su día local, y la interfaz muestra el día, no la hora.
5. El aprendizaje extra (ADR-0050) sigue siendo opcional y explícito.

## Alternativas descartadas
- **Cambiar los pasos de aprendizaje de FSRS a un día.** Alteraría el planificador y la comparación con el ADR-0045; la regla de disponibilidad deja FSRS intacto.
- **Mantener la hora exacta del ADR-0017.** Es lo que generaba sesiones repetidas el mismo día.

## Consecuencias
- Un paso de aprendizaje de FSRS de 10 minutos se presenta al día siguiente. FSRS lo absorbe, porque calcula con el tiempo real transcurrido.
- El ADR-0017 conserva el día local y la regla de la etapa de repaso. Su excepción de minutos ya no rige.
- **Pruebas:** `tests/unit/domain/queue.test.ts` (`availableAtMs`, `isDue` y `pendingRetries`), `tests/e2e/repaso-dias.spec.ts` (cambio de día con el reloj sustituto) y `tests/e2e/salir.spec.ts`.
- **Verificación:** las pruebas E2E del cierre se corrieron en la PC de casa (ver `docs/sprints/sprint-7.md`).
