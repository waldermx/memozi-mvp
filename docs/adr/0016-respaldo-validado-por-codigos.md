# ADR-0016. Respaldo validado antes de escribir, con códigos de error

- **Estado:** Aceptada; **revisada** el 2026-12-03 (ver «Revisión»)
- **Fecha:** 2026-11-27

## Contexto
El respaldo (HU-12) debe rechazar archivos dañados sin modificar el progreso (RNF-06). Los mensajes para el usuario deben estar en el archivo de traducción (RNF-10).

## Decisión
`parseBackup` valida formato, versión y cada repaso antes de cualquier escritura y devuelve un código (`formato-invalido`, `version-no-soportada`, `repaso-invalido`). La interfaz traduce cada código. La importación fusiona por identificador, recalcula las tarjetas afectadas y no duplica al repetirse (ADR-0007). Los ajustes solo se toman del archivo si el dispositivo no tiene ninguno.

## Consecuencias
- Al importar, los ajustes del archivo no sustituyen a los del dispositivo. La regla «el cambio más reciente de cada campo prevalece» del diseño queda para la sincronización, cuando los campos tengan marca de tiempo.

## Revisión (2026-12-03, hallazgos H-09 y H-10 de la revisión técnica)
Tres puntos de este ADR cambiaron:
- **Ajustes.** Desde el sprint 4, los ajustes guardan la fecha de cada campo (Tabla 9) y la importación los fusiona campo por campo con `mergeSettings`: gana el cambio más reciente de cada uno (§4.4). La frase «los ajustes solo se toman del archivo si el dispositivo no tiene ninguno» quedó sustituida.
- **Atomicidad.** «Validado antes de escribir» no bastaba: los repasos, cada tarjeta y los ajustes se escribían en transacciones separadas, y un corte a la mitad dejaba repasos sin su tarjeta recalculada. Ahora `importBackup` calcula todo antes y lo escribe con `writeAtomically`, en una sola transacción sobre repasos, tarjetas, ajustes y datos del dispositivo (RNF-06).
- **Contenido.** El formato 4 (ADR-0046) lleva también las palabras agregadas (ADR-0032) y las etapas de las palabras nuevas (ADR-0034). Las agregadas se unen conservando el orden local; cada etapa queda en la más avanzada de las dos. Las sesiones (Tabla 9, Sesión) siguen sin respaldarse: solo alimentan el resumen y no cambian la cola.
