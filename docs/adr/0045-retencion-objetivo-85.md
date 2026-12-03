# ADR-0045. Retención objetivo de FSRS en 0.85

- **Estado:** Aceptada
- **Fecha:** 2026-12-02

## Contexto
Por defecto, `ts-fsrs` usa `request_retention: 0.9` (90 % de probabilidad estimada de recuerdo al vencer la tarjeta). En práctica de escritura de caracteres de memoria, ese umbral genera una carga diaria de repasos alta frente a tarjetas de reconocimiento pasivo, sin que exista evidencia empírica directa en la literatura que demuestre que 90 % sea óptimo para producción escrita de hanzi frente a 85 %.

## Decisión
Fijar `TARGET_RETENTION = 0.85` (`request_retention: 0.85`) en `src/adapters/scheduling/ts-fsrs-scheduler.ts` manteniendo los 21 pesos predeterminados de FSRS-6 (ADR-0010).

## Consecuencias
- Los intervalos entre repasos se alargan respecto al 0.90 predeterminado, reduciendo la carga diaria de estudio.
- Aumenta ligeramente la proporción esperada de olvidos al vencimiento (~15 % en lugar de ~10 %), lo cual deberá contrastarse con datos reales de uso en una etapa posterior.
- Al ser una constante en el adaptador del puerto `Scheduler` (ADR-0003), puede ajustarse o exponerse como preferencia en el futuro sin modificar el dominio.
