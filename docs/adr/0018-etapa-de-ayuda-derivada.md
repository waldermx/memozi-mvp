# ADR-0018. Etapa de ayuda derivada de los repasos

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-11-30 (sprint 2)

## Contexto
La Tabla 9 incluye la «etapa de ayuda» entre los campos de la Tarjeta, que «se recalcula a partir de sus repasos», pero la especificación no dice qué valores toma ni cómo se calcula. RF-04 y HU-02 definen tres etapas para las palabras nuevas (guía, contorno y lienzo en blanco), y el §3.4 dice que el repaso se escribe de memoria. La Tabla 6 dice que una palabra nueva con errores en el lienzo «se repite en la misma sesión», sin decir con qué ayuda.

El borrador no guardaba la etapa. Una palabra nueva pasaba por las tres etapas la primera vez, y después solo por el lienzo, aunque el estudiante nunca la hubiera escrito bien de memoria.

## Decisión
La etapa de ayuda es parte de la tarjeta y se calcula con sus repasos, igual que el resto del estado (`helpStageOf` en `src/domain/help-stage.ts`):

| Repasos de la palabra | Etapa | Etapas que se recorren |
|---|---|---|
| Ninguno (palabra nueva) | Guía | Guía, contorno y lienzo |
| Todos con «otra vez» (nunca se escribió bien de memoria) | Contorno | Contorno y lienzo |
| Al menos uno con «bien» | Lienzo | Solo el lienzo |

- La cola lleva la etapa de cada repaso (`QueueItem.helpStage`), y la sesión usa la etapa de la tarjeta recién recalculada cuando una palabra se repite.
- La migración del esquema v2 calcula la etapa de las tarjetas del borrador a partir de sus repasos.
- El planificador (ADR-0010) sigue calculando solo su parte (`ScheduleState`). La etapa la agrega el recálculo, para que cambiar de algoritmo no la afecte.

## Alternativas descartadas
- **Guardar la etapa como un contador independiente de los repasos.** Rompe el principio del ADR-0004: un dato que no se puede recalcular no se fusiona bien entre dispositivos.
- **Volver siempre al lienzo después del primer intento**, como en el borrador. Deja la tabla sin uso y obliga a escribir de memoria una palabra que el estudiante nunca logró.
- **Bajar a contorno después de un olvido en la etapa de repaso.** Contradice el §3.4, que pide escribir el repaso de memoria. La pista al tercer error (HU-02) ya cubre ese caso.

## Consecuencias
- Una palabra nueva que falla en el lienzo se repite con contorno y lienzo, en la misma sesión y en las siguientes, hasta el primer acierto de memoria.
- El nivel de ayuda que Penpot muestra en Ajustes (trazos guía, contorno o en blanco) es una preferencia general, distinta de esta etapa por palabra. Se decide en el sprint de ajustes.
- Se propone a la especificación definir el campo (ver «Cambios propuestos a la especificación», n.º 6).

## Revisión del sprint 4 (2026-11-30)
- **ADR-0023:** «difícil» cuenta como escribir la palabra de memoria. La tabla queda: sin repasos, guía; todos «otra vez», contorno; al menos un «bien» o un «difícil», lienzo en blanco.
- **ADR-0024:** las etapas ya no se recorren seguidas. Cada una es un turno de la cola y la palabra vuelve tres turnos más atrás.
- **Revisión del autor (cierre del sprint 4): los repasos no tienen contorno.** La tabla de arriba daba «contorno» a una tarjeta cuyos repasos eran todos «otra vez». Esa tarjeta entraba como repaso en el contorno, y un repaso fallado volvía en el contorno dentro de la sesión. Eso contradecía el §3.4 («para un repaso… el estudiante escribe el carácter de memoria») y la alternativa que este mismo ADR había descartado. Ahora todo repaso empieza y vuelve en blanco (`startingStage`, `completeItem`). La etapa de la tarjeta solo decide con qué ayuda vuelve una palabra **nueva** que falló en su primera sesión.
