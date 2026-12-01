# ADR-0034. El avance de una palabra nueva no se pierde al cerrar la app

- **Estado:** Aceptada por el autor (2026-12-01, pedido n.º 29); los detalles esperan su revisión
- **Fecha:** 2026-12-01 (sprint 6)
- **Precisa:** §3.4 («la sesión se interrumpe en cualquier momento sin perder lo hecho»), HU-05 y la Tabla 9 (Sesión)
- **Completa:** ADR-0018 (etapa de ayuda) y ADR-0024 (cola intercalada)

## Contexto
Al probar el APK, el autor salió a media sesión y no se guardó su avance. En el teléfono, la base no tenía ni repasos ni tarjetas. Cada repaso se guarda al terminar el lienzo en blanco (HU-05), pero:
- lo que se avanza en la guía y el contorno vivía solo en memoria, así que una palabra nueva que pasó la guía volvía a empezar desde la presentación;
- el registro de la sesión solo se guardaba al terminar o al salir con la X. Salir con el botón de Inicio, desde recientes o porque Android cerró la app no lo guardaba.

## Decisión
1. **La etapa alcanzada es avance** (decisión del autor). Al pasar la guía o el contorno, la etapa siguiente se guarda al instante (`recordStageReached`), en `meta` con la clave `etapas`. Las etapas se leen con `parseLearningStages` (`src/domain/learning-progress.ts`):
   - no son repasos de FSRS, porque la guía y el contorno no se califican (Tabla 6);
   - nunca retroceden;
   - no cuentan si la etapa se repite por ver los trazos (ADR-0025, regla 7);
   - se ignoran para una palabra que ya tiene tarjeta, porque desde su primer lienzo en blanco manda la tarjeta (ADR-0018).
2. **La siguiente sesión retoma la palabra.** Las palabras con una etapa guardada van primero entre las nuevas, antes que las agregadas a mi estudio (ADR-0032), y empiezan en esa etapa. La presentación se repite al abrir la sesión, como recordatorio.
3. **La sesión se guarda al pasar a segundo plano** (`visibilitychange`). `closeSession` recibe el identificador de la sesión, así que guardar otra vez actualiza el mismo registro en lugar de duplicarlo.

## Alternativas descartadas
- **Guardar un repaso por cada etapa.** Mezclaría prácticas sin calificar con las calificaciones que usa FSRS, y cambiaría la etapa que se deriva de los repasos (ADR-0018).
- **Guardar la cola entera de la sesión y reanudarla tal cual.** Una sesión vieja reanudada otro día tendría vencimientos que ya no corresponden. Basta con la etapa de cada palabra.
- **Escuchar solo `pause` de Capacitor.** No cubre la PWA; `visibilitychange` cubre las dos.

## Consecuencias
- Las etapas viven en `meta` y no viajan en el respaldo, como las palabras agregadas (ADR-0032). Al importar en otro dispositivo, esas palabras empiezan otra vez en la guía.
- `avance.spec.ts` recarga la página a media palabra (como si Android cerrara la app) y simula el paso a segundo plano.
