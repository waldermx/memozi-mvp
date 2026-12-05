# ADR-0051. El contenido escrito con IA se muestra, se marca y espera revisión humana

- **Estado:** Propuesta (implementada; espera la ratificación del autor). Al cerrar el sprint 7 (2026-12-03) se marcó «Aceptada» porque estaba implementada; el 2026-12-05 volvió a «Propuesta» (N-06 de la revisión del 2026-12-04): aceptarla es decisión del autor.
- **Fecha:** 2026-12-03
- **Precisa:** ADR-0019 (glosas de HSK 2 y 3), ADR-0037 y ADR-0041 (HSK 4 a 6), ADR-0039 (radical y origen), ADR-0048 (significado del carácter)
- **Relacionada con:** RNF-09 (licencias) y la sección de uso de IA de `docs/proceso-spec-driven.md`

## Contexto
Buena parte del texto en español del paquete es un borrador escrito con IA:

| Contenido | Tabla | Cómo se escribió | ADR |
|---|---|---|---|
| Definiciones de HSK 2 y 3 | `content/data/hsk2.psv`, `hsk3.psv` | Con asistencia de IA en la sesión, a partir de CC-CEDICT | 0019 |
| Definiciones de HSK 4 a 6 | `content/data/hsk4.psv` a `hsk6.psv` | `anthropic/claude-sonnet-5.5` por OpenRouter, con `content/scripts/borrador-glosas.ts` | 0037 |
| Significado de los radicales | `content/data/radicales.psv` | El mismo modelo, con `content/scripts/borrador-fichas.ts` | 0039 |
| Origen de los caracteres | `content/data/origen.psv` | Traducción con IA de las pistas de Make Me a Hanzi | 0039 |
| Significado de cada carácter | `content/data/significados.psv` | Claude Code (Haiku), con `content/scripts/borrador-fichas.ts` | 0048 |
| Títulos de las lecciones de HSK 5 y 6 | `content/data/lecciones/titulos.psv` | Con IA, a partir del vocabulario y de los títulos del libro | 0038 |
| Lección de las palabras que no siguen al libro (origen «tema») | `content/data/lecciones/hsk1.psv` a `hsk6.psv` | Con IA; revisado en HSK 1 a 3, no en HSK 4 a 6 | 0038 |

Ninguna de estas tablas ha tenido revisión humana completa. Solo se corrigieron a mano 示, 礻 y 斤 en `radicales.psv`, y se revisó el reparto por tema de HSK 1 a 3. La revisión del 2026-12-03 encontró, en una muestra, significados que confunden al estudiante:
- 子: «hijo; semilla; huevo»;
- 菜: «verdura; platillo; malo»;
- 北: «norte; ser derrotado»;
- 车: «carro; vehículo; tornear»;
- el origen de 墨: «Tiza hecha de tierra 土 negra 黑» (墨 es tinta, no tiza).

Las opciones eran esconder HSK 4 a 6 y las fichas hasta revisarlos, o dejarlos visibles y decir con claridad qué falta.

## Decisión
1. **No se esconde nada.** HSK 4 a 6 siguen integrados (ADR-0041), y la ficha muestra el significado, el radical y el origen.
2. **Se dice en todos los lugares donde se lee:**
   - la cabecera de cada tabla en `content/data/`;
   - `licencias/LEEME.md` de cada paquete, generado por `content/scripts/build-content.ts`;
   - «Acerca de y licencias», en la tarjeta «Contenido escrito con IA»;
   - el README y `docs/pendientes.md`.
3. **Las correcciones se hacen a mano en la tabla** (`content/data/*.psv`) y el paquete se regenera con `npm run content:build`. Los scripts de borrador no corren en `content:build`, así que una corrección manual no se pierde y el paquete sigue siendo reproducible.
4. Los ejemplos de arriba quedan en `docs/pendientes.md` como punto de partida de la revisión.

## Alternativas descartadas
- **Ocultar HSK 4 a 6 hasta revisarlos.** Contradice el ADR-0041, que decidió integrarlos, y quita contenido útil cuyo pinyin y trazos sí están validados.
- **Corregir ahora toda la muestra con otro modelo.** Cambiaría un borrador por otro sin revisión humana.

## Consecuencias
- El estudiante sabe que una definición puede estar mal y tiene a dónde reportarla.
- **[Autor]:** revisar las tablas (al menos HSK 1 a 3, los significados de sus 618 caracteres y su origen) antes de la prueba con personas. La tesis debe decir qué contenido se escribió con IA y cómo se revisó.
- **Pruebas:** `tests/unit/ui/acerca.test.ts` y `tests/e2e/ajustes.spec.ts` comprueban la tarjeta de «Acerca de».
