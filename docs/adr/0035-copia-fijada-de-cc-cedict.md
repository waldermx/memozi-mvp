# ADR-0035. Copia fijada de CC-CEDICT en el repositorio

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-01 (sprint 6)
- **Revisa:** ADR-0013 (fuentes del contenido fijadas por commit y SHA-256)

## Contexto
El ADR-0013 fija cada fuente por URL y SHA-256, y trata la URL de CC-CEDICT como una «instantánea». No lo es: `https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.zip` es la exportación que MDBG regenera cada día.

En la máquina del autor no se notó, porque el script reutiliza la copia ya descargada en `content/sources/`, que no se versiona. En la primera ejecución de la integración continua en GitHub (2026-12-01, ejecución `46701282425`), el paso «Paquete de contenido reproducible» descargó la versión del día y falló por SHA-256. MDBG no publica instantáneas con fecha.

## Decisión
- La instantánea usada para generar los paquetes (27 de noviembre de 2026, SHA-256 `0ff746b3…`) se versiona en `content/fuentes-fijadas/cedict-2026-11-27.zip`, de 3,9 MB.
- `content/sources.json` conserva la URL de origen, para la procedencia y para actualizar en el futuro, y agrega `copiaFijada` con la ruta de esa copia.
- `build-content.ts` usa la copia fijada cuando existe, en lugar de descargar. Verifica el SHA-256 igual que antes: si alguien cambia la copia sin cambiar el hash, falla.
- Las demás fuentes (Make Me a Hanzi y complete-hsk-vocabulary) siguen sin copia, porque sus URL llevan el commit y son estables.

## Consecuencias
- La generación del paquete es reproducible en cualquier máquina sin depender de MDBG, y lo comprueba la integración continua en cada cambio.
- El repositorio crece 3,9 MB. CC-CEDICT es CC BY-SA 4.0, que permite redistribuirlo con atribución. La atribución ya está en `public/content/hsk*/licencias/` y en el README.
- Actualizar CC-CEDICT supone descargar la exportación nueva, guardarla con otra fecha en `content/fuentes-fijadas/`, cambiar `sources.json` (archivo, nombre y hash) y regenerar los paquetes.
- Verificado: en un checkout limpio, sin `content/sources/`, `npm run content:build` produce `public/content/` idéntico byte a byte.
