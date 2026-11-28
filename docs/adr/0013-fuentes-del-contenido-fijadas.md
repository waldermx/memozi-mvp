# ADR-0013. Fuentes del contenido fijadas por commit y SHA-256

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El paquete HSK 1 depende de tres fuentes externas (Make Me a Hanzi, CC-CEDICT y la tabla de palabras). Si una fuente cambia sin aviso, la generación deja de ser reproducible. El RNF-09 exige licencias conocidas para cada dato.

## Decisión
- `content/sources.json` fija cada fuente: URL con commit (Make Me a Hanzi) o instantánea (CC-CEDICT) y su SHA-256.
- `content/scripts/build-content.ts` descarga y verifica antes de usar; si el hash no coincide, falla.
- La tabla de palabras (`content/data/hsk1.psv`) es curada y versionada en el repositorio. Su pinyin se valida contra CC-CEDICT: el script no escribe el paquete si hay una discrepancia.
- Las definiciones en español son traducción propia a partir de CC-CEDICT y se publican con CC BY-SA 4.0.
- Los trazos de Make Me a Hanzi se distribuyen con su licencia (Arphic PL) y el diccionario con LGPL 3, en `public/content/hsk1/licencias/`.

## Consecuencias
- La misma entrada produce bytes idénticos (verificado al regenerar).
- Actualizar una fuente exige cambiar `sources.json` con su nuevo hash y revisar la licencia.
- Limitación conocida: la lista de HSK 1 no trae el tono de sandhi (p. ej., 不 antes de cuarto tono); se usa la forma de citación de CC-CEDICT.
