# ADR-0050. Aprendizaje extra con cantidad libre y sin tope diario

- **Estado:** Aceptada al cerrar el sprint 7 (2026-12-03): se conserva la cantidad libre. Se documenta como quedó construida. La Tabla 9 de la tesis se alineó el 2026-12-04 (T2/T6) y ya dice «sin tope diario».
- **Fecha:** 2026-12-03. El código es del 2026-12-02 (`43ce77d`).
- **Revisa:** ADR-0026, punto 4 («Aprender caracteres nuevos» armaba otro bloque del ritmo)

## Contexto
El ADR-0026 fija un cupo diario de palabras nuevas según el ritmo (5, 10 o 15). En «Todo al día», el botón «Aprender caracteres nuevos» de Penpot armaba una sesión con otro bloque del mismo tamaño. Durante el sprint 7 el botón pasó a pedir cuántas palabras estudiar en ese momento. La revisión del 2026-12-03 señaló que la cantidad no tiene tope, que no había un ADR que lo dijera y que la Tabla 9 de la tesis dice otra cosa: «en Inicio, solicitar un bloque extra (tope de uno al día)».

## Decisión
1. «Aprender caracteres nuevos» abre el diálogo «Aprendizaje extra». Pregunta «¿Cuántas palabras nuevas quieres aprender?» y sugiere el tamaño del ritmo.
2. El diálogo advierte que aprender más palabras hoy aumentará mucho los repasos de los próximos días. También dice cuántas palabras hay disponibles.
3. La cantidad va de 1 al número de palabras disponibles de los niveles en práctica y las agregadas (ADR-0042 y ADR-0032). `prepareSession` rechaza cualquier valor que no sea un entero positivo.
4. **No hay tope diario.** El estudiante puede repetir el aprendizaje extra cuantas veces quiera. Es una decisión suya y explícita, avisada en el diálogo, nunca un valor predeterminado (ADR-0026, punto 4).
5. El botón solo aparece con todo al día, así que el cupo de hoy ya está cumplido o no quedan nuevas en la sesión normal. Las palabras extra cuentan como empezadas hoy (`newWordsStartedOn`, ADR-0026) y el cupo de mañana no cambia.

## Alternativas descartadas
- **Un bloque extra al día, como decía la Tabla 9 de la tesis antes del 2026-12-04.** Al cerrar el sprint se decidió conservar la cantidad libre: el aviso del diálogo basta y la decisión es del estudiante. Volver al tope es un cambio pequeño en `prepareSession` si el autor lo prefiere.
- **Repetir el bloque fijo del ritmo.** No dejaba estudiar dos o tres palabras sueltas antes de dormir.

## Consecuencias
- Un estudiante puede acumular muchos repasos. La previsión a 30 días de Avances (ADR-0049) lo hace visible.
- La Tabla 9 de la tesis decía «tope de uno al día». Se corrigió el 2026-12-04 (T2/T6) y ya coincide con la app (revisión del 2026-12-04, N-08).
- **Pruebas:** `tests/unit/application/study.test.ts` (`extraNewWords`) y `tests/e2e/aprendizaje-extra.spec.ts`.
