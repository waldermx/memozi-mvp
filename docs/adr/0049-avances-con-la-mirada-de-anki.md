# ADR-0049. Avances con la mirada de las estadísticas de Anki

- **Estado:** Propuesta (implementada; espera la ratificación del autor): al cerrar el sprint 7 (2026-12-03) se conservó la pantalla y se documentó como quedó construida. Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-03, escrito al cerrar el sprint. La pantalla se construyó el 2026-12-02 (`f42b6dc`).
- **Revisa:** ADR-0031 (puntos 3 a 5: actividad, previsión a 7 días y aciertos por semana)
- **Implementa:** HU-09, RF-11 y §3.5 de la especificación; pantallas «Avances» y «Avances · sin datos» de Penpot

## Contexto
El ADR-0031 armó «Avances» con lo que dibujaba Penpot: palabras por nivel, previsión a 7 días y aciertos por semana. Durante el sprint 7 la pantalla se rehízo con la mirada de las estadísticas de Anki, que conoce buena parte de quien estudia chino con repetición espaciada. El trabajo se hizo sin ADR; la revisión del 2026-12-03 (H-11) lo señaló porque el código y las pruebas ya citaban un «ADR-0049» que no existía.

Anki tiene más gráficas de las que MemoZi puede llenar con sentido. Algunas se escribieron y no se mostraron: respuestas por nota, retención por nivel, intervalos y palabras difíciles. Se retiraron como código muerto (H-12, `2ac28a6`).

## Decisión
Avances muestra cinco tarjetas, en este orden. Los cálculos son funciones puras de `src/domain/progress-stats.ts` y usan el día local (ADR-0017 y ADR-0047):

1. **Hoy** (`dailyReviews`, último día): repasos de hoy y cuántos fueron sin «otra vez».
2. **Tu colección** (`levelBreakdown` y `studyTotals`): palabras aprendidas de las del paquete, retención (repasos sin «otra vez» entre el total, la «true retention» de Anki) y tiempo de estudio total.
3. **Repasos por día · 30 días** (`dailyReviews`): barras apiladas con los repasos sin «otra vez» y los que tuvieron «otra vez». Debajo, el total y los días con actividad.
4. **Previsión de repasos · 30 días** (`reviewForecast`). Usa la misma fecha disponible que la cola (ADR-0047). Las atrasadas cuentan hoy.
5. **Palabras aprendidas por nivel** (`levelBreakdown`): de HSK 1 a 6, aprendidas de total, por repasar y nuevas.

Reglas comunes:
- Las palabras marcadas como conocidas (`origen: 'omitida'`, ADR-0046) no cuentan como repaso, acierto, tiempo ni día estudiado.
- Cada gráfica tiene un texto alternativo con sus cifras (RNF-04).
- Sin repasos se muestra «Avances · sin datos» con «Empezar sesión».
- La racha y el mapa de calor siguen en Inicio (ADR-0031, punto 2).

## Alternativas descartadas
- **Copiar todas las gráficas de Anki.** Respuestas por botón, intervalos y «difíciles» dicen poco con la calificación automática (ADR-0023) y saturan la pantalla de un teléfono.
- **Conservar los aciertos por semana de Penpot.** La retención de la colección y las barras por día dan la misma información con una sola definición de acierto.

## Consecuencias
- Penpot ya no coincide con la pantalla. La diferencia se documenta en vez de cambiar Penpot (grupo B del plan del sprint 7).
- **[Autor]:** la retención que muestra Avances (sin «otra vez») no es la de la Tabla 6 de la tesis ni la del objetivo de FSRS (0,85, ADR-0045). Conviene decir en la tesis cuál de las dos se reporta.
- **Pruebas:** `tests/unit/domain/progress-stats.test.ts`, `tests/e2e/avances.spec.ts` y `tests/e2e/accesibilidad.spec.ts`.
