# ADR-0024. Cola intercalada: cada etapa es un turno

- **Estado:** Aceptada por el autor (2026-11-30, al revisar los ADR después del sprint 5). Él pidió el intercalado y eligió la distancia de 3 turnos
- **Fecha:** 2026-11-30 (sprint 4)
- **Modifica:** Figura 3 y §3.4 de la especificación; ADR-0018 (repetición con contorno y lienzo)

## Contexto
La Figura 3 recorre las tres etapas de una palabra nueva una tras otra: guía, contorno y lienzo en blanco. El ADR-0018 hace lo mismo cuando una palabra falla, que vuelve con contorno y lienzo seguidos. Con la presentación, el estudiante escribe el mismo carácter tres o cuatro veces sin pausa, y la tercera vez lo copia de la memoria inmediata, no de la de largo plazo.

Al revisar el sprint 3, el autor pidió que, al terminar un carácter, la sesión pase a otro (`docs/pendientes.md`, n.º 11; propuesta n.º 14).

## Decisión
1. **Cada etapa es un turno de la cola.** Un elemento de la sesión es una palabra en una etapa (`SessionItem` en `src/domain/session.ts`). La cola de HU-03 no cambia: los repasos vencidos van primero, del más atrasado al más reciente, y después las palabras nuevas. Cada palabra entra con su etapa de inicio (ADR-0018).
2. **Las etapas sin calificar devuelven la palabra tres turnos más atrás** con la etapa siguiente (`advanceStage`, `INTERLEAVE_GAP = 3`). Si quedan menos de tres turnos, la palabra va al final. Con una sola palabra en la sesión, sus etapas se repiten seguidas.
3. **La presentación y la guía son el mismo turno** (ADR-0021): la presentación prepara el trazo que se hace enseguida.
4. **El lienzo en blanco se califica** (Tabla 6 y ADR-0023):
   - «Bien» y «difícil» quitan la palabra de la sesión.
   - «Otra vez» la devuelve **al final** de la cola, como dice la Tabla 6, con la etapa de su tarjeta recién recalculada: contorno si nunca se escribió de memoria, lienzo si ya se escribió. Desde ahí sigue intercalándose.
5. **El progreso de la barra superior cuenta turnos** («Ejercicio 3 de 12»): los hechos más los que faltan según la etapa de cada palabra en la cola (`sessionProgress`). El total crece cuando una palabra vuelve por «otra vez».
6. **El indicador de pasos de una palabra nueva siempre tiene cuatro segmentos** (presentación, guía, contorno y lienzo) y marca el de la etapa del turno, aunque la palabra retome en el contorno.
7. **Revisión del ADR-0018.** «Difícil» también cuenta como haber escrito la palabra de memoria (ADR-0023): una tarjeta con al menos un «bien» o un «difícil» se practica en el lienzo en blanco.

## Alternativas descartadas
- **Mandar la palabra al final de la cola tras cada etapa.** Da rondas (todas las guías, luego todos los contornos) y, con diez palabras nuevas y varios repasos, la palabra vuelve 15 o 20 turnos después. El autor eligió una distancia corta.
- **Repetir las etapas seguidas** (la Figura 3 vigente). Es lo que el autor pidió cambiar.
- **Que «otra vez» también vuelva a tres turnos.** La Tabla 6 dice «al final de la cola de la sesión», y no hay motivo para apartarse.

## Consecuencias
- Salir a media sesión con una palabra nueva entre la guía y el lienzo no registra nada de esa palabra (Tabla 6: «sale antes de terminar la palabra»). En la siguiente sesión empieza otra vez en la guía.
- La barra superior dice «Ejercicio» en lugar de «Palabra», porque una palabra nueva ocupa tres turnos.
- La constante se revisa con datos de uso, como el umbral del ADR-0023.
- Se actualiza la propuesta n.º 14: rehacer la Figura 3 y el §3.4 con la cola intercalada.
