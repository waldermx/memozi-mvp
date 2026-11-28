# ADR-0016. Respaldo validado antes de escribir, con códigos de error

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El respaldo (HU-12) debe rechazar archivos dañados sin modificar el progreso (RNF-06). Los mensajes para el usuario deben estar en el archivo de traducción (RNF-10).

## Decisión
`parseBackup` valida formato, versión y cada repaso antes de cualquier escritura y devuelve un código (`formato-invalido`, `version-no-soportada`, `repaso-invalido`). La interfaz traduce cada código. La importación fusiona por identificador, recalcula las tarjetas afectadas y no duplica al repetirse (ADR-0007). Los ajustes solo se toman del archivo si el dispositivo no tiene ninguno.

## Consecuencias
- Al importar, los ajustes del archivo no sustituyen a los del dispositivo. La regla «el cambio más reciente de cada campo prevalece» del diseño queda para la sincronización, cuando los campos tengan marca de tiempo.
