# ADR-0019. Contenido de HSK 2 y 3 con el mismo proceso y glosas en borrador

- **Estado:** Aceptada (las glosas de HSK 2 y 3 esperan la revisión del autor)
- **Fecha:** 2026-11-30 (sprint 2)

## Contexto
RF-15 (Should, sprint 2) pide «incorporar el vocabulario de los niveles HSK 2 y 3 con el mismo proceso de datos». El proceso de HSK 1 (ADR-0006 y ADR-0013) parte de una tabla curada (`content/data/hsk1.psv`), valida el pinyin contra CC-CEDICT y los trazos contra Make Me a Hanzi, y falla si algo no cuadra. Para HSK 2 y 3 faltaban tres cosas:
- Una lista de referencia de cada nivel, para saber que no faltan ni sobran palabras.
- Las glosas en español.
- Una forma de validar las frases que CC-CEDICT no registra completas, como 打篮球.

## Decisión
- **Lista de referencia:** `wordlists/exclusive/old/{1,2,3}.json` de complete-hsk-vocabulary (Yanis Zafirópulos; MIT, con significados de CC-CEDICT bajo CC BY-SA 4.0), fijada por commit (`4ce901f`) y SHA-256 en `content/sources.json`. Es la misma copia que usaba el proyecto anterior. Las listas «exclusivas» quitan las palabras que ya están en un nivel inferior: HSK 2 tiene 147 palabras y HSK 3, 298. La generación falla si la tabla curada no coincide exactamente con la lista, o si repite una palabra. Con esta lista también se comprueba la de HSK 1.
- **Glosas:** `hsk2.psv` y `hsk3.psv` llevan glosas en español redactadas a partir de CC-CEDICT. Son un borrador hecho con asistencia de IA (ver `docs/proceso-spec-driven.md`) y lo dicen en la fuente de cada definición (Tabla 9, Definición: «Borrador de traducción a partir de CC-CEDICT (CC BY-SA 4.0), pendiente de revisión del autor»). Cuando el autor las revise, solo cambia esa fuente.
- **Frases:** si una palabra de varios caracteres no está completa en CC-CEDICT, se acepta cuando se puede partir en entradas de CC-CEDICT cuyas lecturas, en orden, dan el pinyin de la tabla.
- **Paquetes:** uno por nivel (`public/content/hsk{1,2,3}/`), con la versión de contenido 1.1.0 y la licencia de cada fuente. La app carga los tres. El catálogo los ordena por nivel y número, así que las palabras nuevas salen primero de HSK 1.
- **Lecciones:** se numeran dentro de cada nivel. Siguen siendo bloques de 10 en el orden de la lista (ADR-0011).

## Consecuencias
- El catálogo pasa de 150 a 595 palabras, y la PWA precachea unos 2 MB de trazos.
- Las cifras de Avances dicen «HSK 1 a 3». El desglose por nivel que muestra Penpot queda para el sprint 5.
- El punto de partida que propone Penpot (empezar en HSK 2 o 3) ya tiene contenido. Su decisión de diseño es del sprint 5.
- **Riesgo:** una glosa en borrador puede ser imprecisa. El riesgo se limita porque la fuente lo declara y porque el pinyin y los trazos sí están validados automáticamente.
