<!--
Copia de ~/Desarrollo/memozi/design/temas/GUIA-DE-ESTILO.md (repositorio anterior, que no se modifica), traída el
2026-12-03 para que el repositorio del MVP sea autosuficiente (H-27 de la revisión). El texto no cambia.
Las rutas design/temas/, themes/*.css, mockup.css y build.py son del repositorio anterior. En el MVP, los tokens
están en src/ui/tema/tokens.css, generados con npm run design:tokens (scripts/design/build-tokens.ts, ADR-0020).
-->

# Guía de estilo de MemoZi

Compendio de los cuatro libros de diseño de interfaces de la biblioteca (Kavita), aplicado a la
sistema de temas de `design/temas/` (`themes/*.css`, `mockup.css`, `build.py`). Los ejemplos de
color de §2 son del tema por defecto, **Calma**; §13 explica los temas y cómo agregar otro. Cada regla lleva su fuente.
Las referencias completas están al final.

| Libro | Qué aporta aquí |
| --- | --- |
| Yablonski (2024), *Laws of UX*, 2.ª ed. | Leyes psicológicas: Fitts, Hick, Miller, Jakob, Von Restorff, Doherty, pico-final, estética-usabilidad |
| Krug (2014), *Don't Make Me Think, Revisited* | Jerarquía visual, convenciones, ruido, afordancias en móvil, accesibilidad |
| Tidwell, Brewer y Valencia (2020), *Designing Interfaces*, 3.ª ed. | Color, tipografía, legibilidad, patrones móviles y de acción |
| MacDonald (2019), *Practical UI Patterns for Design Systems* | Valores por defecto, divulgación progresiva, retroalimentación, principios de un sistema de diseño |

---

## 1. Principios

Escritos como «X aun por encima de Y», el formato que MacDonald (2019, cap. 4) recomienda porque
obliga a decidir qué pierde cuando dos cosas buenas chocan.

1. **El trazo aun por encima del adorno.** En la pantalla de práctica, lo único importante es el lienzo
   y el trazo que toca. Todo lo demás se quita o se apaga (Tidwell et al., 2020, pp. 299–300; Krug,
   2014, cap. 3).
2. **La claridad aun por encima de la coherencia.** Si algo queda bastante más claro rompiendo un poco
   la regla, gana la claridad (Krug, 2014, cap. 3).
3. **La convención aun por encima de la originalidad.** El estilo es de cartel chino, pero los controles
   se comportan como en cualquier app: cerrar arriba a la izquierda, ajustes con el ícono de
   deslizadores, herramientas abajo (Yablonski, 2024, cap. 1; Krug, 2014, cap. 3).
4. **La accesibilidad aun por encima de la estética.** Un diseño bonito hace que la gente perdone
   errores de uso y también los esconde en las pruebas (Yablonski, 2024, cap. 7).
5. **La calma aun por encima del impacto.** MemoZi es para concentrarse en escribir: contraste bajo
   en lo que no es texto, colores apagados, espacio y curvas. El contraste fuerte produce tensión y el
   bajo calma (Tidwell et al., 2020, p. 262); los colores saturados dan energía y cansan la vista, y
   los apagados calman (p. 263); el espacio amplio y los círculos se sienten tranquilos (pp. 275–276).
   Una interfaz mínima deja la atención en la tarea (pp. 290–291).
6. **Una cosa destacada por pantalla.** Si todo grita, nada se oye (Krug, 2014, cap. 3; Yablonski,
   2024, cap. 8).

## 2. Color

### Cada color significa una sola cosa (tema Calma)

| Token | Valor | Significa | Nunca se usa para |
| --- | --- | --- | --- |
| `--mz-brand` (bermellón de sello, 朱) | `#a4443a` | Trazo activo, número del trazo actual, sello y estampa | Bloques, botones, fondos: solo áreas chicas |
| `--mz-accent` (celadón pálido, 青瓷) | `#d9e3d8` | Lo seleccionado o lo actual: opción elegida, panel abierto, carácter en estudio | Texto |
| `--mz-accent-edge` / `--mz-success` (verde azulado, 黛青) | `#3d615b` | Borde de lo seleccionado; progreso y lo aprendido | Adorno |
| `--mz-ink` (tinta) | `#2e2a26` | Texto, trazos del usuario y **la** acción principal (botón de tinta) | — |
| `--mz-control` | `#7f7568` | Borde de lo que se toca (≥ 3:1) | Divisores |
| `--mz-line` | `#d6cdbd` | Divisores y bordes pasivos, con poco contraste a propósito | Bordes de controles |
| `--mz-bg` / `--mz-surface` / `--mz-canvas` | papel de arroz | Fondos | — |

**Por qué:** si un color se usa a la vez para «progreso» y para decorar un bloque, deja de significar
algo. Para la calma, el único color saturado es el bermellón, y ocupa muy poca superficie. Los colores saturados se usan poco y el grueso de la paleta va apagado, para que el
acento destaque (Tidwell et al., 2020, p. 263).

### Reglas

- Texto oscuro sobre fondo claro o al revés. **Prueba:** pasar la pantalla a escala de grises; la
  jerarquía tiene que seguir leyéndose (Tidwell et al., 2020, p. 259).
- **El color no puede ser la única señal.** Lo seleccionado lleva relleno ocre, borde, sombra y
  negrita. El trazo nuevo en «Orden de trazos» es rojo y además más oscuro que los anteriores
  (Tidwell et al., 2020, p. 264; Yablonski, 2024, cap. 8).
- Contraste mínimo AA: 4.5:1 para texto y 3:1 para gráficos (Krug, 2014, cap. 12). Medido:

  | Par | Contraste |
  | --- | --- |
  | Tinta sobre papel | 12.2 |
  | Texto atenuado sobre `surface` / celadón | 5.0 |
  | Verde azulado sobre `surface` | 5.3 |
  | Bermellón sobre `surface` | 4.7 |
  | Papel sobre tinta (botón principal) | 12.2 |
  | Borde de control sobre papel | 3.2 (mínimo 3 para gráficos) |
  | Divisores sobre papel | 1.4: solo decorativos, nunca para marcar un control |

- **Error = ámbar, nunca rojo** (el rojo es el trazo activo). Propuesta: `#8a5a12` (`#d9a05b` en
  oscuro) para ícono y borde, sobre un fondo tenue (`error-bg`), con el texto en color normal y siempre
  con ícono y mensaje. Valores por tema en `PROMPT-FIGMA.md`.

## 3. Tipografía

| Rol | Fuente | Tamaño mínimo |
| --- | --- | --- |
| Logo, pinyin grande, títulos (incluido «Ficha») | DM Serif Display (solo peso 400) | 21 px |
| Definiciones, significados, palabras | Source Serif 4 | 15 px |
| Etiquetas, botones, números | Archivo | 13 px |
| Carácter modelo | LXGW WenKai (kai) | — |
| Sello, estampa | ZCOOL QingKe HuangYou | Solo adorno |

- **Las fuentes de exhibición son para cosas grandes:** títulos y marca, nunca controles, formularios
  ni texto largo (Tidwell et al., 2020, p. 268). Por eso DM Serif no va en botones y se pasó de 22 a
  24 px en «en 4 días».
- **Sin mayúsculas sostenidas:** todo va en minúscula inicial, rótulos incluidos. Las mayúsculas se leen
  peor y suenan más formales y fuertes (Tidwell et al., 2020, pp. 274–275).
- Se combinan una serif y una sans; nunca dos fuentes parecidas (Tidwell et al., 2020, p. 271).
- El texto largo va alineado a la izquierda. El centrado se reserva para piezas cortas, como el pinyin
  en «De memoria» (Tidwell et al., 2020, p. 272).
- **Pinyin:** DM Serif no trae ǎ ǐ ǒ ǔ ya compuestas; el navegador las arma bien. Con ǖ ǘ ǚ ǜ el tono
  se encima con los puntos (女 nǚ, 绿 lǜ, 旅游 lǚyóu): esas sílabas van en Source Serif 4.
- El carácter modelo siempre en kai: es lo que el usuario copia, así que necesita forma de escritura
  a mano.

## 4. Forma y afordancias

- **Lo que se toca parece tocable.** El diseño plano borra pistas, así que hay que compensar con
  borde, forma y posición (Krug, 2014, cap. 10). En MemoZi, botón = borde de tinta + esquina redonda,
  y las píldoras solo para cosas que se tocan.
- **Nada que no se toque parece botón.** Se quitaron las píldoras de «Trazo 4 de 5» y «De memoria», que
  parecían botones sin serlo.
- **Sin sombras.** La profundidad se marca con relleno (celadón = elegido, tinta = acción principal) y
  con bordes `--mz-control` en lo que se toca. Las sombras duras de la versión pop daban energía,
  no calma.
- En móvil no hay *hover*: nada importante puede depender de pasar el cursor (Krug, 2014, cap. 10).
- Radios: 18 px en tarjetas, 28 px en contenedores grandes, píldora en botones. Las esquinas
  redondeadas también mejoran la precisión del toque (Yablonski, 2024, cap. 2).

## 5. Tamaño y posición de lo que se toca

- **Mínimo 48 × 48 px** por objetivo y **8 px** entre objetivos. Son mínimos: pasarse es mejor
  (Yablonski, 2024, cap. 2, tabla 2-1; Material Design 48 dp, WCAG 44 px).
- Si el ícono es chico, el área tocable crece con relleno invisible (*Generous Borders*; Tidwell et
  al., 2020, pp. 325–328). Los íconos del encabezado miden 24 px pero responden en 48 px.
- Las acciones frecuentes y la principal van abajo, donde llega el pulgar (Yablonski, 2024, cap. 2).
- El botón que cierra una tarea («Practicar») es grande, con texto y no solo ícono, y está al final
  del recorrido de la vista (*Prominent “Done” Button*; Tidwell et al., 2020, pp. 396–402).

## 6. Jerarquía, agrupación y texto

- **Jerarquía visual en tres pasos** (Krug, 2014, cap. 3): lo más importante es lo más visible; lo
  relacionado se ve relacionado; lo que contiene a otra cosa la envuelve.
- **Zonas claras:** cada bloque de la ficha es una zona con un solo tema, para que el ojo decida rápido
  qué ignorar (Krug, 2014, cap. 3; Miller en Yablonski, 2024, cap. 3).
- **Divulgación progresiva:** lo que pocos necesitan va oculto detrás de un disparador. El «Origen»
  muestra dos líneas y «Leer más» (MacDonald, 2019, cap. 2).
- **Quitar la mitad de las palabras**, y luego la mitad de lo que quede (Krug, 2014, cap. 5).
- **Menos opciones cuando urge decidir** y marcar la recomendada (Hick en Yablonski, 2024, cap. 4).
  Cada grupo del panel tiene a lo mucho tres opciones, y la que se sugiere viene elegida por defecto
  (*Good defaults*; MacDonald, 2019, cap. 2).
- En el teléfono, el contenido va en una sola columna y en el orden de lectura (Tidwell et al., 2020,
  p. 300).

## 7. Interacción y retroalimentación

- **Responder en menos de 400 ms** al terminar un trazo. Si la evaluación tarda, el trazo se queda
  pintado mientras tanto (Doherty en Yablonski, 2024, cap. 10).
- **La respuesta aparece donde ocurrió la acción:** en el lienzo, no en un aviso lejano (MacDonald,
  2019, cap. 3).
- **Tolerar trazos imprecisos** y convertirlos a lo que espera el sistema; los límites se explican con
  claridad (Postel en Yablonski, 2024, cap. 5). La complejidad de evaluar el trazo la carga la app, no
  el usuario (Tesler en Yablonski, 2024, cap. 9).
- **Explorar sin miedo:** «Deshacer» siempre visible y con varios niveles (*Safe Exploration*,
  *Multilevel Undo*; Tidwell et al., 2020, pp. 12, 418–421).
- **Los gestos significan lo mismo en toda la app**: un gesto aprendido no puede hacer otra cosa en un
  modo especial (*Habituation*; Tidwell et al., 2020, pp. 18–19).
- **Sesiones cortas:** abrir y practicar sin configurar nada, y retomar donde se quedó (*Microbreaks*;
  Tidwell et al., 2020, p. 19).
- **Cuidar el pico y el final:** la gente recuerda el momento más intenso y el último. La sesión
  termina con un resumen positivo y el próximo repaso; el error se trata con suavidad, porque lo
  negativo se recuerda más (Yablonski, 2024, cap. 6).

## 8. Textura y adorno

- Nada de semitono. El ruido de papel va al 8 % y **solo detrás de zonas sin texto**. Detrás de letras chicas casi
  nunca funciona (Tidwell et al., 2020, p. 278). El ruido de papel queda en 10 % de opacidad.
- El adorno en caracteres chinos se limita al sello de la marca y a la estampa «新字», que además dice
  algo: que el carácter es nuevo. Se quitaron la franja vertical «永字八法» y la etiqueta «设置», porque
  eran ruido en la pantalla de práctica (Krug, 2014, cap. 3).
- Se aplica la regla de Krug de tratar todo como ruido hasta que demuestre lo contrario (2014, cap. 3).

## 9. Accesibilidad (mínimos para el código)

De Krug (2014, cap. 12), más lo de arriba:

- Encabezados reales (`h1`–`h3`) en orden y etiquetas (`label`) en cada control.
- Todo se puede hacer con teclado, incluidas las opciones del panel.
- Texto alternativo en imágenes; los íconos llevan siempre texto visible.
- Contraste AA, color nunca solo (§2) y respeto a `prefers-reduced-motion` en animaciones de trazos
  (Yablonski, 2024, cap. 8).

## 10. Revisión rápida por pantalla

- [ ] ¿Hay una sola acción principal (botón de tinta)? ¿El bermellón está solo en el trazo activo y los sellos?
- [ ] ¿Cada color se usa con su único significado (§2)?
- [ ] En escala de grises, ¿se sigue leyendo qué es lo importante y qué está elegido?
- [ ] ¿Todo lo tocable mide al menos 48 px y tiene 8 px de aire?
- [ ] ¿Nada que no se toca parece botón?
- [ ] ¿Ningún texto mide menos de 13 px? ¿Nada en mayúsculas sostenidas?
- [ ] ¿Se puede quitar la mitad de las palabras?
- [ ] ¿Hay textura detrás de texto?
- [ ] ¿Hay algo saturado, con sombra o en bloque oscuro que no sea la acción principal?

## 11. Qué cambió en el mockup al aplicar la guía

| Antes | Después | Regla |
| --- | --- | --- |
| «Ver trazos» en botón rojo | Todas las herramientas iguales | §1.5, §2: rojo solo para la acción principal |
| Barra superior roja en «De memoria» | Encabezado crema igual a los demás | Coherencia y una sola cosa destacada (§1) |
| Ficha con cuatro bloques de colores distintos | Ocre = carácter actual, tinta = cierre, rojo = «Practicar»; el resto en crema | §2: cada color, un significado; Krug: «gritar» |
| «Origen» en jade | En crema, dos líneas y «Leer más» | §2 y §6 (divulgación progresiva) |
| «Trazo 4 de 5» y «De memoria» en píldora | Texto simple | §4: nada que no se toca parece botón |
| Rótulos en mayúsculas de 10.5–11 px muy espaciados | Mayúsculas de 12–13 px; herramientas en minúscula inicial | §3 |
| Herramienta «Trazos» | «Ver trazos» | §6 (Krug: claridad) |
| Íconos del encabezado con área de 24 px y botón de ajustes de 44 px | Área de 48 px | §5 |
| Trazo nuevo distinguido solo por color | Trazos anteriores más claros | §2: color nunca solo |
| Estampa ocre | Sello rojo sobre papel | §2: ocre es «seleccionado» |
| Franja «永字八法» y etiqueta «设置» | Fuera | §8 |
| «en 4 días» en DM Serif a 22 px | 24 px | §3 |
| Sombra en el recuadro del carácter modelo | Sin sombra | §4 |
| Repetición sin sugerencia | «Si no sabes, deja Estándar.» | §6 (Hick, valores por defecto) |
| Textura de papel al 14 % | 10 % | §8 |

### Segunda pasada: de «pop» a «calma» (pedido: tranquilidad y concentración)

| Antes (pop) | Ahora (calma) | Regla |
| --- | --- | --- |
| Fondo rojo con semitono | Piedra clara lisa | §1.5, §8 |
| Bermellón en logo, botón principal, estampa y bloques | Bermellón solo en trazo activo, número de trazo y sellos | §1.5, §2 |
| Ocre saturado para lo elegido | Celadón pálido con borde verde azulado | §2 (colores apagados calman) |
| Panel de ajustes en tinta | Panel en `surface`, claro | §1.5 (sin bloques de alto contraste junto al lienzo) |
| Bordes de tinta de 2–2.5 px y sombras duras | Bordes de 1.5 px; tenues si son pasivos, `--mz-control` si se tocan; sin sombras | §4 |
| Barras de progreso gruesas con borde | Barras finas de 6 px | §1.5 |
| Botón «PRACTICAR» rojo en mayúsculas | «Practicar» en botón de tinta | §2, §3 |
| Rótulos en mayúsculas | Minúscula inicial | §3 |
| «FICHA» en Archivo extendido | «Ficha» en DM Serif | §3 |

## 12. Lo que los libros no resuelven

- **Probar con personas.** Los cuatro insisten: tres o cuatro usuarios en una prueba informal
  encuentran los problemas grandes (Krug, 2014, cap. 9), y un diseño bonito los oculta (Yablonski,
  2024, cap. 7).
- **Color de error:** hay propuesta (ámbar, §2), falta probarla con personas.
- **Modo oscuro:** Tidwell sugiere fondos oscuros en tabletas para reducir el brillo (2020, p. 259). Hay
  una propuesta «Calma oscuro» en `PROMPT-FIGMA.md` (contraste AA verificado); falta pasarla a
  `themes/`.
- **Choques con la guía v0** del repositorio (azul vs. bermellón, escala de tamaños, radio 8 px): ver
  `README.md`.

## 13. Temas intercambiables

Los temas cambian **solo tokens** (`--mz-*`), nunca la estructura: misma disposición, mismos
componentes y mismas reglas de §4–§9. Así el usuario cambia el aspecto sin aprender otra app
(Jakob y la habituación: Yablonski, 2024, cap. 1; Tidwell et al., 2020, pp. 18–19).

| Rol | Calma (por defecto) | Pop | Té |
| --- | --- | --- | --- |
| Inspiración | Papel de arroz y celadón | Cartel chino retro (中式复古) | Empaque de té 雾里红 |
| Fondo / superficie | `#f2ede3` / `#e8e1d3` | `#f6e7cb` / `#eed7aa` | `#f4f2ed` / `#e7e5dc` |
| Seleccionado o actual | Celadón pálido `#d9e3d8` + borde 黛青 | Ocre `#e7a859` + borde de tinta + sombra roja | Musgo sólido `#536a3e`, texto papel |
| Progreso | 黛青 `#3d615b` | Jade `#1f6b55` | Oliva `#7c7c42` (solo gráficos) |
| Acción principal | Botón de tinta | Botón bermellón en mayúsculas | Botón de tinta en versalitas |
| Bermellón | Trazo activo, sellos | Además: marca, acción principal | Trazo activo, sellos cuadrados |
| Forma | Redonda, sin sombra, 1.5 px | Redonda, sombra dura, 2–2.5 px | Recta (2–4 px), sin sombra, 1 px |
| Títulos | DM Serif Display | DM Serif Display | Source Serif 4 seminegrita; números en DM Serif cursiva |
| Rótulos | Minúscula inicial | Mayúsculas | Versalitas espaciadas (0.14 em) |
| Sensación | Calma, concentración | Energía | Orden, quietud |

**Pop contradice el principio 5 a propósito:** es para quien quiera energía y nunca va por defecto.

### Para agregar un tema

1. Copiar `themes/calma.css` a `themes/<nombre>.css`, cambiar el selector a
   `:root[data-theme='<nombre>']` y ajustar valores. Todos los tokens deben estar definidos.
2. Agregar el nombre a `THEMES` en `build.py` y correr `python3 build.py --png`.
3. Revisar: contraste AA (§2), prueba en escala de grises, un significado por color y la lista de §10.
4. El carácter modelo sigue en kai y el trazo activo tiene que distinguirse por algo más que el color.

---

## Referencias

Krug, S. (2014). *Don't make me think, revisited: A common sense approach to web usability* (3.ª ed.).
New Riders.

MacDonald, D. (2019). *Practical UI patterns for design systems: Fast-track interaction design for a
seamless user experience*. Apress. https://doi.org/10.1007/978-1-4842-4938-3

Tidwell, J., Brewer, C., y Valencia, A. (2020). *Designing interfaces: Patterns for effective
interaction design* (3.ª ed.). O'Reilly Media.

Yablonski, J. (2024). *Laws of UX: Using psychology to design better products & services* (2.ª ed.).
O'Reilly Media.
