# ADR-0026. Cupo diario de palabras nuevas

- **Estado:** Aceptada por el autor (2026-11-30, sprint 4)
- **Fecha:** 2026-11-30 (sprint 4)
- **Precisa:** el ADR-0011 (ritmos), HU-03 y RF-02

## Contexto
HU-03 pide agregar palabras nuevas «hasta el límite del ritmo elegido», y el ADR-0011 fijó el límite **por sesión** (5, 10 o 20). Así, al terminar una sesión, Inicio volvía a ofrecer otras diez palabras nuevas, y el límite no limitaba nada. RF-02 habla de presentar «cada día» las palabras vencidas, y el ritmo describe cuánto se aprende al día.

Penpot tiene el estado «Inicio · todo al día»: dice cuándo es el siguiente repaso y ofrece «Aprender caracteres nuevos».

## Decisión
1. **El ritmo fija las palabras nuevas por día local** (`newWordsPerDay`). Se cuentan las palabras cuyo primer repaso cae hoy en el reloj del estudiante (`newWordsStartedOn`, ADR-0017). Una segunda sesión del mismo día trae los repasos y solo lo que falte del cupo.
2. Una palabra nueva que se deja antes del lienzo en blanco no deja repaso (Tabla 6), así que no gasta cupo.
3. **Sin nada pendiente, Inicio muestra «Todo al día»** con la fecha y la hora del siguiente repaso («mañana a las 08:30»), como pide HU-03.
4. **«Aprender caracteres nuevos»** (Penpot) aparece en «Todo al día» si quedan palabras del catálogo sin empezar. Arma una sesión con otro bloque del ritmo, aunque el cupo de hoy esté cumplido. Es una decisión explícita del estudiante, no un valor predeterminado.

## Alternativas descartadas
- **Límite por sesión** (el ADR-0011). Abrir otra sesión al terminar daba otras diez palabras sin tope.
- **Bloquear las palabras nuevas al cumplir el cupo.** Penpot ofrece seguir, y el estudiante que tiene tiempo no debe esperar al día siguiente.

## Consecuencias
- `buildQueue` recibe `newPerDay` y `newStartedToday`; `prepareSession` lee el registro de repasos para contarlas.
- Los números del ritmo siguen siendo provisionales (ADR-0011). Penpot propone 5, 10 y 15, y se unifica en el sprint 5 (propuesta n.º 9).
- Se propone precisar HU-03: «palabras nuevas hasta el límite diario del ritmo elegido» (propuesta n.º 15).
