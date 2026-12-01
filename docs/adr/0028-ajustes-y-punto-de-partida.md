# ADR-0028. Ajustes de Penpot y punto de partida por nivel

- **Estado:** Aceptada por el autor con un cambio (2026-11-30, al revisar los ADR después del sprint 5): se quita el «nivel de ayuda» (regla 3, revocada en el sprint 6)
- **Fecha:** 2026-11-30 (sprint 5)
- **Revisa:** ADR-0011 (números de los ritmos), ADR-0018 (etapa de ayuda) y el I-2 de `docs/pendientes.md`
- **Modifica:** RF-10, RF-13, HU-08, HU-11, Figura 2, Tabla 7 (Ajustes) y Tabla 9 (Ajustes) de la especificación

## Contexto
La especificación (RF-13, HU-11, Tabla 7) pide ajustar el ritmo, el tema, la mano dominante y el tamaño del texto, y restablecer los valores. La Figura 2 pide elegir un punto de partida y un ritmo, con tres opciones cada uno. Penpot dibuja otra cosa:

| | Especificación | Penpot |
|---|---|---|
| Ritmos | Tres, sin números (ADR-0011: 5, 10 y 20) | 5, 10 y 15 caracteres nuevos al día |
| Punto de partida | «empiezo de cero · ya sé algo de HSK 1» (la figura), tres opciones (el texto) | HSK 1, 2 o 3 |
| Tema | Uno de cuatro (Calma, Calma oscuro, Pop, Té), contra la regla de tres opciones | Tema (Calma, Pop, Té) y Modo (Claro, Oscuro, Sistema) |
| Otros ajustes | Mano dominante, tamaño del texto, restablecer | Nivel de ayuda, Audio, Recordatorios, Reducir movimiento |

En la revisión anterior (I-2), el autor había decidido que las palabras de los niveles saltados se dieran por sabidas y se confirmaran poco a poco.

## Decisión
El autor pidió dar prioridad a Penpot (2026-11-30):

1. **Ritmos: 5, 10 y 15 palabras nuevas por día** (`newWordsPerDay`). Resuelve la parte de los ritmos de la propuesta n.º 9. El cupo sigue siendo por día local (ADR-0026).
2. **Punto de partida = nivel de las palabras nuevas** (`newWordsLevel`: 1, 2 o 3). Funciona como si cada nivel fuera un mazo:
   - Las palabras nuevas salen del nivel elegido, en orden de lección. Si se acaban, siguen las de los niveles superiores y después las de los inferiores, para que nunca falten palabras nuevas (`newWordOrder`).
   - Los repasos no dependen del nivel. Todas las tarjetas vencidas entran a la cola diaria, de cualquier nivel.
   - No es indispensable terminar un nivel para pasar a otro, y el nivel se cambia en Ajustes cuando se quiera.
   - **Revierte la decisión de I-2:** las palabras de los niveles que no se eligen no se dan por sabidas. Siguen como nuevas y llegan cuando les toque.
3. **Revocada en el sprint 6 por el autor.** Las palabras nuevas vuelven a la progresión del sprint 4 (guía → contorno → en blanco; solo se califica el lienzo en blanco, Tabla 6), y una palabra que vuelve por «otra vez» retoma en la etapa de su tarjeta (ADR-0018). Un ajuste guardado antes se descarta al leerlo (`normalizeSettings`), como la mano dominante. El texto original queda como registro:

   *Texto revocado:* **Nivel de ayuda = etapa con la que empiezan las palabras nuevas** (`initialHelp`: guía, contorno o en blanco; la guía es el valor predeterminado). Es el «Práctica · nivel de ayuda» de Penpot, leído de modo que no contradiga la Tabla 6 ni el §3.4:
   - Los repasos se escriben siempre en blanco (§3.4); el ajuste solo afecta al aprendizaje.
   - La palabra nueva se presenta en su primer turno, empiece en la etapa que empiece (ADR-0021).
   - El ajuste es un tope de ayuda: si una palabra vuelve por «otra vez», retoma en la etapa de su tarjeta (ADR-0018), pero nunca en una con más ayuda que la elegida (`withHelpLimit`).
4. **Tema y modo por separado** (`theme`: Calma, Pop o Té; `mode`: claro, oscuro o sistema; el claro es el predeterminado, como en Penpot). Cada selector tiene tres opciones, como pide la guía de estilo. «Sistema» sigue `prefers-color-scheme`. Pop y Té necesitan una variante oscura que Penpot todavía no tiene (ver las Consecuencias).
5. **Audio** (activado por defecto) y **Reducir movimiento** (desactivado por defecto) son interruptores. Audio solo se muestra si hay una voz en chino (HU-18, ADR-0029). Reducir movimiento se suma a la preferencia del sistema, que ya se respetaba.
6. **Se quedan, aunque Penpot no los tiene:**
   - El **tamaño del texto**, por accesibilidad (RNF-04).
   - **Restablecer**, que piden la Tabla 7 y Pressman (2010, p. 315).
7. **Salen:**
   - La **mano dominante**: se guardaba pero no cambiaba nada, y Penpot la quitó.
   - **Recordatorios**: son notificaciones, RF-20 (Won't).

   Se proponen a la especificación (propuesta n.º 16).
8. **Restablecer escribe cada campo con la fecha actual** (`resetSettings`). No toca el progreso (Tabla 7: «ninguna opción borra el progreso»).
9. **Ajustes guardados antes de este ADR.** «Calma oscuro» se lee como tema Calma con modo oscuro. La mano dominante se descarta, y los campos que falten toman su valor predeterminado con fecha cero.

## Alternativas descartadas
- **Dar por sabidas las palabras de los niveles saltados** (I-2). El autor la cambió por los niveles como mazos: dar palabras por sabidas sin un repaso real falsea Avances y la cola.
- **Restablecer con los valores predeterminados y fecha cero.** Al importar un respaldo anterior, sus valores viejos ganarían la fusión por campo (§4.4) y el restablecimiento se perdería.
- **Nivel de ayuda también para los repasos.** Contradice el §3.4: el repaso se escribe de memoria.
- **El nivel de ayuda como ajuste** (regla 3, revocada). El autor lo quitó al revisar el ADR y pidió volver a la progresión del sprint 4. `study.test.ts` comprueba que un ajuste viejo con otra etapa ya no cambia nada.
- **Un solo selector con los cuatro temas.** Rompe la regla de tres opciones por ajuste (Yablonski, 2024, p. 39).
- **Ritmos 5, 10 y 20.** Con el cupo diario y «Aprender caracteres nuevos» (ADR-0026), 20 palabras nuevas de escritura al día es mucho, y Penpot propone 15.

## Consecuencias
- La Tabla 9 (Ajustes) cambia: ritmo, nivel de las nuevas, tema, modo, tamaño del texto, audio y reducir movimiento, cada campo con su fecha.
- Pop y Té en modo oscuro se derivan de sus tokens claros con contraste AA probado (`design-tokens.test.ts`). Se propone al autor dibujarlos en Penpot (propuesta n.º 17).
- El respaldo conserva el formato 2: los ajustes se normalizan campo por campo, así que un respaldo viejo se lee sin cambios.
