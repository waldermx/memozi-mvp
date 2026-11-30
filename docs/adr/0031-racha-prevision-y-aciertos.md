# ADR-0031. Avances por nivel, racha, previsión y aciertos

- **Estado:** Propuesta (espera la revisión del autor)
- **Fecha:** 2026-11-30 (sprint 5)
- **Implementa:** HU-09 y RF-11; §3.5 de la especificación; pantallas «Avances», «Avances · sin datos» e «Inicio» de Penpot

## Contexto
La especificación (HU-09, §3.5) pide mostrar las palabras aprendidas, por repasar y nuevas de cada nivel, y la actividad de los últimos 30 días, todo calculado a partir del registro local. También conserva la racha del wireframe «como información, no como castigo». Penpot agrega una previsión de repasos a 7 días y los aciertos por semana, dibuja la actividad como una cuadrícula de 28 días y pone en Inicio la racha (siete puntos) y los «últimos caracteres aprendidos». Ninguna de las dos fuentes define cómo se calcula cada cifra.

## Decisión
Los cálculos viven en `src/domain/progress-stats.ts`, son funciones puras y usan el día local del estudiante (ADR-0017, Tabla 14):

1. **Por nivel** (`levelBreakdown`). Para HSK 1, 2 y 3: total, aprendidas (tarjeta en la etapa de repaso de FSRS), por repasar (la misma regla de la cola, RF-02) y nuevas (sin tarjeta). Penpot solo dibuja las aprendidas; las otras dos cifras las pide HU-09 y se escriben debajo de la barra.
2. **Racha** (`streakOf`). Días locales seguidos con al menos un repaso.
   - Si hoy todavía no hay repasos, la racha cuenta hasta ayer. No se pierde mientras el día no termine, y no se avisa de que se va a perder (§3.5; MacDonald, 2019, cap. 5).
   - Inicio muestra los últimos siete días como puntos: lleno si hubo repasos y vacío si no. Hoy, sin repasos, va vacío y sin otra marca.
3. **Actividad.** Se mantienen los 30 días de HU-09, dibujados como la cuadrícula de Penpot: una fila por semana, de lunes a domingo, y cada celda con su fecha y su número de repasos como texto accesible.
4. **Previsión a 7 días** (`reviewForecast`). Tarjetas que vencen en cada uno de los próximos siete días locales, contando hoy. Las atrasadas cuentan en hoy, porque ahí se van a repasar.
5. **Aciertos por semana** (`weeklyAccuracy`). Cuatro bloques de siete días que terminan hoy (S1 es el más antiguo). En cada uno: repasos y repasos con «bien» (Tabla 6, ADR-0023). La barra es el porcentaje; una semana sin repasos queda vacía, no en cero por ciento.
6. **Últimos aprendidos** (`recentlyLearned`). Las cuatro palabras más recientes escritas de memoria por primera vez (un «bien» o un «difícil»), de la más reciente a la más antigua. Cada una abre su ficha.
7. **Sin repasos** se muestra el estado «Aún no hay datos» de Penpot, con «Empezar sesión».

## Alternativas descartadas
- **Que la racha se corte a medianoche si hoy no hay repasos.** Castiga al que estudia por la noche, contra el §3.5.
- **Actividad de 28 días, como la cuadrícula de Penpot.** HU-09 pide 30; la cuadrícula admite una quinta fila.
- **Contar las atrasadas el día en que vencieron.** La previsión mira hacia adelante y no tendría dónde ponerlas.
- **Aciertos como «bien» o «difícil».** «Difícil» lleva errores o una pista; los aciertos son los repasos sin ayuda.

## Consecuencias
- Se propone a la especificación definir la racha y agregar la previsión y los aciertos por semana a HU-09 (propuesta n.º 18).
- Las gráficas tienen un texto alternativo que dice las cifras (RNF-04): no dependen del color ni de la forma.
