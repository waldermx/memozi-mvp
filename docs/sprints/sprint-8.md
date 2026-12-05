# Sprint 8. Calidad

- **Rama:** `sprint-8-calidad` (desde `main` en `sprint-7`, `99c47f0`)
- **Fecha:** 2026-12-05
- **Objetivo:** arreglar lo que la revisión del 2026-12-04 (`informe-app-final.md`) dejó abierto y que no necesita una decisión del autor, sin cambiar el comportamiento de la app.

## Punto de partida
| # | Hallazgo | Hueco |
|---|---|---|
| 1 | H-13 | `startApp` tenía 919 líneas en una sola clausura; la sesión solo se probaba con E2E |
| 2 | N-05 | La ficha no decía qué texto es un borrador escrito con IA |
| 3 | H-07 y N-04 | Cinco errores de la muestra revisada seguían en las tablas: 子, 菜, 北, 车 y el origen de 墨 |
| 4 | H-19 | `origen: 'omitida'` en español entre campos en inglés |
| 5 | H-24 | Colores de respaldo del lienzo escritos a mano |
| 6 | N-06, N-07, N-08, N-09, N-12, N-13 y H-16 | Estados de ADR, matriz, textos desfasados, una migración O(n×m), la regla de idioma y restos de homogeneidad |

## Hecho
1. **Controladores de la interfaz (H-13, ADR-0052, Propuesta).**
   - `startApp` compone siete módulos de `src/ui/controladores/`: contexto, apariencia, navegación, diálogos, respaldo, bienvenida y sesión.
   - Cada módulo recibe sus dependencias en un objeto con tipo. La espera entre caracteres, el reloj, el quiz y el animador se inyectan.
   - `app.ts` pasa de 1 011 a 369 líneas. El comportamiento no cambia: la suite E2E pasa igual que antes del cambio.
   - 62 pruebas unitarias nuevas en `tests/unit/ui/controladores/` (jsdom y un lienzo falso).
2. **Marca de borrador de IA en la ficha (N-05, ADR-0051).**
   - El catálogo marca `definitionDraft` cuando la fuente que publica el paquete empieza con «Borrador» (HSK 2 a 6).
   - La ficha del diccionario y la de la sesión dicen «Borrador escrito con IA, pendiente de revisión: puede tener errores.» junto a la definición.
   - La tarjeta «Caracteres» dice siempre que sus notas son un borrador.
   - La nota es texto visible, pequeño y atenuado. La prueba de contraste suma el texto atenuado sobre la tarjeta en los seis temas (RNF-04).
   - Pruebas: `ficha-borrador.test.ts`, `package-catalog.test.ts` y dos E2E en `ficha-origen.spec.ts`.
3. **Cinco correcciones a mano en las tablas (H-07, N-04).**
   - `significados.psv`: 子 «niño; hijo; sufijo de sustantivos», 菜 «verdura; platillo; comida», 北 «norte; del norte», 车 «vehículo; carro; coche».
   - `origen.psv`: 墨 «Tinta hecha de tierra 土 negra 黑». La pista de Make Me a Hanzi dice «Chalk»; la corrección se aparta de la fuente a propósito.
   - La cabecera de cada tabla lo anota. Siguen pendientes de la revisión del autor, como el resto.
   - Contenido 1.2.1. La fuente de las glosas de HSK 2 y 3 ahora dice «con asistencia de IA», como el ADR-0019.
   - `content:build` es reproducible: dos corridas dan los mismos archivos.
4. **H-24.** El generador de tokens escribe `src/ui/tema/colores-respaldo.ts` con los colores de Calma, y `hanzi-writer-quiz.ts` los importa.
5. **N-09.** `migrateScheduler` agrupa los repasos por palabra una sola vez (`replayAll` en `src/application/replay.ts`).
6. **Documentos.**
   - Los 14 ADR marcados «Aceptada» sin el autor vuelven a «Propuesta (implementada)» (N-06). No es una ratificación: el autor decide.
   - El ADR-0014 dice que lo revisó el 0041 (N-12).
   - RNF-03 queda «Parcial» en la matriz (N-07).
   - Los textos que decían que la tesis choca con la Tabla 9 se actualizan (N-08).
   - Regla de idioma de los identificadores en `CONTRIBUTING.md` (N-13).
   - `package.json` dice HSK 1 a 6. El CHANGELOG usa un solo rótulo, «Agregado», y ya no tiene la sección vacía «[Sin publicar]» (H-16).

## No hecho
- **H-19, renombrar `origen`.** Se evaluó y se dejó como pendiente n.º 39. La migración segura (formato de respaldo 5 con alias de lectura del 4) cambia el formato que la tesis describe campo por campo, y una instalación anterior rechazaría los respaldos nuevos. Decidirlo le toca al autor.
- **N-07, segunda parte.** Cargar `palabras.json` de HSK 4 a 6 en segundo plano cambiaría el arranque. Primero hay que medirlo en el teléfono (pendiente n.º 46).
- Lo que la revisión marca para el autor: push (N-01), ícono de la app (N-02), ratificar los ADR, la regla de cuatro notas y la tarjeta «Pro».

## Desviaciones
1. **Firefox inestable con la PC cargada.** En la corrida del refactor, dos pruebas de Firefox pasaron solo en el reintento (`retries: 1`, H-26):
   - `accesibilidad.spec.ts:94` (tema Calma): «Page crashed» dentro de axe;
   - `pantallas.spec.ts:79`: el mensaje ya se había ido antes de medirlo.
   La carga de la PC llegó a 20 con cuatro núcleos. Ninguna de las dos toca el código que cambió.

## Verificación final
Corridas en la PC de casa (i5-6500, cuatro núcleos, Node 24), con el árbol copiado por `rsync` a `~/Desarrollo/memozi-mvp-ci`:

1. **Después del refactor** (`122546b`, H-13 y ADR-0052): `npm run ci` pasa; el contenido es reproducible; E2E: 314 pasan a la primera, 2 de Firefox pasan en el reintento (ver «Desviaciones»), 38 se omiten a propósito y ninguna falla. 14,9 min.
2. **Final** (`bbb074b`, todo el sprint salvo este documento):
   - **`npm run ci`** (tipos, lint, pruebas, cobertura y licencias): pasa. 65 archivos y 629 pruebas (539 al cerrar el sprint 7).
   - **Cobertura de `src/domain` y `src/application`** (umbral del 90 %): sentencias 97,54 %, ramas 94,76 %, funciones 98,81 % y líneas 97,88 %.
   - **Cobertura por capas** (`npm run test:coverage:capas`, sin umbral): `ui` pasa de 27,78 % a 49,76 % de sentencias; `ui/controladores`, 80,56 %.
   - **Contenido reproducible:** `npm run content:build` no cambia nada en `public/content` (contenido 1.2.1).
   - **Build:** precaché de 619 archivos (21 192 KiB); JS principal de 173 kB (55 kB con gzip).
   - **E2E (Playwright, tres perfiles):** 322 pasan, 38 se omiten a propósito, 0 fallan y 0 necesitaron reintento. 15,0 min. Son las 316 del sprint 7 más las dos nuevas de la marca de IA en cada perfil.
- **Sin medir:** RNF-03 en el teléfono (pendiente n.º 46).
