# ADR-0017. Vencimiento por día local

- **Estado:** Aceptada. **Sustituida en parte** por el [ADR-0047](0047-repasos-por-dia-local.md) (2026-12-02): la excepción de minutos del aprendizaje y el reaprendizaje ya no rige; el día local y la regla de la etapa de repaso siguen.
- **Fecha:** 2026-11-30 (sprint 1)

## Contexto
RF-02 pide «presentar cada día las palabras vencidas», y la Tabla 14 exige probar casos de borde de cambio de día y de zona horaria. La especificación no dice cuándo empieza ni cuándo termina «cada día». El borrador comparaba el vencimiento con el instante exacto, lo que tenía dos efectos:
- Una tarjeta programada a 4 días que vencía a las 15:00 no aparecía en la sesión de las 9:00 de ese mismo día.
- El estudiante, que no ve horas sino fechas («próximo repaso: mañana»), no podía predecir la cola.

FSRS programa la etapa de repaso en días enteros. Los pasos de aprendizaje y reaprendizaje, en cambio, son de minutos.

## Decisión
- **Etapa de repaso:** la tarjeta vence durante todo su día local, es decir, si su fecha es menor o igual al último milisegundo del día local actual (`isDue` en `src/domain/queue.ts`).
- **Aprendizaje y reaprendizaje:** se respeta la hora exacta.
- **Día local:** se calcula en el dominio (`src/domain/calendar.ts`) con el desfase horario que entrega el puerto `Clock.utcOffsetMinutes`. En producción ese desfase viene de `Date.getTimezoneOffset` y en las pruebas es fijo. Si el horario cambia, se usa el desfase vigente al terminar el día.
- **Una sola regla para todo:** la cola, el contador «por repasar» de Inicio y Avances, y la ventana de 30 días de actividad (días de calendario, no bloques de 24 h) usan la misma regla.

## Consecuencias
- Lo que dice Inicio coincide con la sesión.
- Las pruebas fijan la zona (México, UTC-6; Shanghái, UTC+8; un cambio de horario ficticio) sin depender de la máquina.
- **Riesgo aceptado:** una tarjeta puede repasarse hasta unas horas antes de su vencimiento exacto. FSRS lo absorbe, porque calcula la retención con el tiempo real transcurrido.
- Se propone añadir esta regla a la especificación (ver «Cambios propuestos a la especificación» en `docs/proceso-spec-driven.md`).
