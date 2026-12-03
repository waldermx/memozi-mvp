# ADR-0045. Retención objetivo de FSRS en 0,85, con versión del planificador y recálculo al arrancar

- **Estado:** Aceptada (sprint 7; la versión y el recálculo se agregaron el 2026-12-03 por el hallazgo H-08 de la revisión técnica)
- **Fecha:** 2026-12-02, revisada el 2026-12-03
- **Precisa:** ADR-0010 (FSRS-6 con los 21 pesos por defecto) y ADR-0004 (las tarjetas se derivan de los repasos)

## Contexto
Por defecto, `ts-fsrs` usa `request_retention: 0.9`: programa cada repaso para cuando la probabilidad estimada de recordar baja al 90 %. En la escritura de memoria, que exige más que reconocer, ese umbral produce una carga diaria de repasos alta.

La literatura respalda practicar la escritura para recordar caracteres chinos (Xu et al., 2013) y distribuir el estudio con intervalos amplios (Kim y Webb, 2022), pero no fija un porcentaje óptimo de retención para producir hanzi de memoria. En vocabulario receptivo, Eglington y Pavlik (2020) compararon umbrales cercanos al 86 % y al 94 % y no encontraron diferencia significativa entre ellos. Es el mismo argumento que usa la tesis (§3.10.2).

Referencia: Eglington, L. G., y Pavlik, P. I., Jr. (2020). Optimizing practice scheduling requires quantitative tracking of individual item performance. *npj Science of Learning, 5*(1), Article 15. https://doi.org/10.1038/s41539-020-00074-4

Hasta el sprint 6, los repasos se guardaban con `schedulerVersion: 'fsrs-6'` y las tarjetas se calculaban con 0,90 y tres notas. La revisión del 2026-12-03 (H-08) señaló que cambiar la retención y agregar la nota Easy (ADR-0023 revisado) sin cambiar la versión deja dos problemas:
- los datos ya no dicen con qué parámetros se programó cada repaso;
- las tarjetas guardadas solo se recalculaban al repasar esa palabra o al importar un respaldo, así que convivían intervalos calculados con los dos criterios.

## Decisión
1. **Retención.** `TARGET_RETENTION = 0.85` (`request_retention: 0.85`) en `src/adapters/scheduling/ts-fsrs-scheduler.ts`, con los 21 pesos por defecto de FSRS-6 (ADR-0010). Es un parámetro inicial sujeto a validación.
2. **Versión del planificador.** `SCHEDULER_VERSION = 'fsrs-6@r0.85'`, construida en el adaptador a partir del algoritmo y de `TARGET_RETENTION`, para que no se desalineen. Cada repaso nuevo guarda esa versión (Tabla 9, Repaso). `fsrs-6`, sin sufijo, queda como el nombre de la retención 0,90 de los sprints 1 a 6.
3. **Recálculo al arrancar.** `migrateScheduler` (`src/application/scheduler-migration.ts`) compara la versión guardada en `meta.schedulerVersion` con la actual. Si no coinciden:
   - recalcula todas las tarjetas con `replayCard` a partir de los repasos (ADR-0004), incluidas las palabras marcadas como conocidas (`origen: 'omitida'`, ADR-0046);
   - escribe las tarjetas y la versión nueva en **una sola transacción** (`writeAtomically`, RNF-06).
4. **Idempotencia.** Con la versión al día no escribe nada. Si la escritura falla, la versión no se anota y el siguiente arranque lo reintenta. Como `replayCard` es determinista, repetirlo da el mismo resultado.
5. **Los repasos no se reescriben.** Conservan la versión con la que se programaron: es historia inmutable (ADR-0004).

## Alternativas descartadas
- **Recalcular solo al repasar cada palabra.** Era el comportamiento anterior: deja la cola mezclada durante semanas.
- **Reescribir `schedulerVersion` en los repasos viejos.** Rompe la inmutabilidad y borra el dato de con qué criterio se programaron.
- **Exponer la retención como ajuste.** Se puede hacer más adelante sin tocar el dominio; hoy no hay datos para recomendar otro valor.

## Consecuencias
- **Intervalos.** Se alargan frente al 0,90 por defecto, y la carga diaria baja. Aumenta la proporción esperada de olvidos al vencer la tarjeta (de ~10 % a ~15 %). Hay que contrastarlo con datos reales de uso.
- **Datos existentes.** En el primer arranque con esta versión, todas las tarjetas guardadas se recalculan con 0,85 y la escala de cuatro notas. Las fechas de vencimiento cambian (en general, se alejan). Los repasos con `schedulerVersion: 'fsrs-6'` siguen diciendo que se programaron con 0,90.
- **Comparabilidad.** Desde esta versión, cualquier análisis de retención puede separar los repasos por `schedulerVersion`. Comparar empíricamente 0,85 contra 0,90 queda como trabajo futuro (tesis, cap. 6).
- **Respaldo.** Importar un respaldo hecho con otra versión recalcula las tarjetas con la actual, como antes (ADR-0016).
- **Costo.** El recálculo lee todo el registro una vez por cambio de versión. Con los volúmenes del MVP (miles de repasos) tarda milisegundos. Si el registro crece mucho, se puede guardar una instantánea (tesis, cap. 6).
- **Pruebas:**
  - `tests/unit/application/scheduler-migration.test.ts`: recálculo, repasos intactos, una sola escritura, idempotencia, palabras omitidas, instalación nueva y reintento tras un fallo;
  - `tests/integration/indexeddb-progress.test.ts`: la escritura atómica guarda todo o nada;
  - `tests/integration/ts-fsrs-scheduler.test.ts`: la retención.
