# ADR-0042. Niveles en la práctica en lugar del nivel de las palabras nuevas

- **Estado:** Aceptada (decisión del autor, sprint 7, 2026-12-01)
- **Fecha:** 2026-12-01
- **Revoca:** ADR-0028, regla 2 (punto de partida = nivel de las palabras nuevas, `newWordsLevel`); ADR-0037, punto 7
- **Precisa:** ADR-0032 (agregar a mi estudio), ADR-0026 (cupo diario), Figura 2 (bienvenida) y HU-11

## Contexto
Desde el sprint 5, Ajustes y la bienvenida piden un solo nivel, «Palabras nuevas · nivel». Las nuevas salían de ese nivel; al acabarse, de los superiores y al final de los inferiores. Con seis niveles, el autor lo revisó el 2026-12-01 y lo encontró poco adecuado: pidió que el ajuste desaparezca y que, en su lugar, se elija **qué niveles van a la práctica**, desde la bienvenida o desde el diccionario, agregando palabras sueltas o el nivel entero.

## Decisión
1. **Ajuste `practiceLevels`**: la lista de niveles en práctica, de 0 a 6 elementos, sin repetir y en orden. Reemplaza a `newWordsLevel`. Se guarda y se fusiona como los demás ajustes, con su fecha (§4.4).
2. **De dónde salen las palabras nuevas**, en este orden, sin pasar del cupo diario (ADR-0026):
   1. las agregadas a mi estudio, en el orden en que se agregaron (ADR-0032);
   2. las de los niveles en práctica, del nivel menor al mayor y, dentro de cada uno, por lección y número (ADR-0038).

   Las palabras de un nivel que no está en práctica no salen como nuevas, salvo que se agreguen sueltas. Ya no se pasa solo a otros niveles cuando se acaba uno.
3. **Los repasos no cambian.** Toda tarjeta vencida entra a la cola, sea del nivel que sea, aunque su nivel se haya quitado de la práctica. Quitar un nivel solo deja de traer sus palabras nuevas.
4. **Bienvenida** (Figura 2): «¿Qué niveles quieres practicar?», con casillas de HSK 1 a 6 y HSK 1 marcado. Se puede seguir sin ningún nivel: entonces las nuevas salen solo de las palabras que se agreguen desde el diccionario.
5. **Diccionario.** Sobre la primera lección de cada nivel visible, una barra con el botón «Agregar HSK n a la práctica» o «Quitar HSK n de la práctica»: el nombre del botón dice lo que hará. No aparece al buscar. «Agregar a mi estudio» sigue en la ficha de cada palabra.
6. **Inicio.** Si no hay niveles en práctica ni palabras agregadas pendientes, en lugar de «nuevas de hoy» dice «Agrega un nivel o palabras desde el diccionario», con un botón al diccionario.
7. **Ajustes** ya no muestra el nivel.
8. **Migración.** Un `newWordsLevel` guardado o en un respaldo se lee como `practiceLevels: [n]`, con la misma fecha. Antes, ese nivel era de donde salían primero las nuevas.

## Alternativas descartadas
- **Ruta continua por lecciones** (HSK 1 lección 1 → … → HSK 6 lección 40, con «Empezar desde aquí»). Propuesta del asistente; el autor prefirió elegir niveles.
- **Elegir lecciones activas.** Más fino, pero más trabajo de interfaz y el autor no lo pidió.
- **Conservar el paso a otros niveles al acabarse uno.** Traería palabras de niveles que la persona no eligió.

## Consecuencias
- HU-11 pierde una opción de Ajustes, y la Figura 2 cambia de «punto de partida» a «niveles en práctica» (propuesta a la especificación).
- **Pruebas:** unitarias del orden de las nuevas con varios niveles y sin ninguno, de la migración y de la fusión del ajuste; E2E de la bienvenida con HSK 1 y 3, de agregar y quitar un nivel desde el diccionario y de Inicio sin niveles. Se reemplaza la E2E «el nivel de las nuevas y el ritmo cambian la siguiente sesión».
