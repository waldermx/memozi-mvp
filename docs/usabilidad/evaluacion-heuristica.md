# Evaluación heurística del primer uso y de la sesión (sprint 5)

- **Fuente:** Tabla 14 de la especificación, fila «Usabilidad»: «Comprensión del primer uso y de la sesión. Evaluación heurística (sprint 5) y, si es posible, prueba con tres personas en una mañana (Krug, 2014, cap. 9)».
- **Versión evaluada:** rama `sprint-5-primer-uso`, compilación de producción (`vite preview`), Chromium a 390 × 844 y a 1440 × 900, tema Calma claro y oscuro.
- **Decisión del autor (2026-11-30):** dos pasadas independientes, la del asistente de IA y la del autor, que se juntan. Además, el autor hará la prueba con tres personas (sección 5).

## 1. Método
Se usan las diez heurísticas de Nielsen (1994), una lista de principios generales de diseño de interfaces que se revisan pantalla por pantalla. Cada evaluador recorre las tareas por su cuenta, anota cada problema con la heurística que incumple y le asigna una severidad. Después se juntan las listas. Nielsen recomienda de tres a cinco evaluadores; con dos pasadas se encuentran menos problemas, y por eso se agrega la prueba con personas (sección 5).

| # | Heurística |
|---|---|
| H1 | Visibilidad del estado del sistema |
| H2 | Coincidencia entre el sistema y el mundo real |
| H3 | Control y libertad del usuario |
| H4 | Consistencia y estándares |
| H5 | Prevención de errores |
| H6 | Reconocer en lugar de recordar |
| H7 | Flexibilidad y eficiencia de uso |
| H8 | Diseño estético y minimalista |
| H9 | Ayudar a reconocer, diagnosticar y recuperarse de errores |
| H10 | Ayuda y documentación |

**Severidad** (Nielsen, 1994): 0, no es un problema de usabilidad; 1, cosmético, solo se corrige si sobra tiempo; 2, menor, prioridad baja; 3, mayor, importante corregirlo; 4, catástrofe, hay que corregirlo antes de publicar.

**Regla del sprint:** los problemas de severidad 3 y 4 se corrigen en el sprint. Los de 2 o menos se anotan y el autor decide.

**Tareas recorridas:**
1. Abrir la app por primera vez y llegar a la primera práctica: bienvenida, nivel y meta, tema, práctica con 一 e instalación.
2. Saltar la bienvenida.
3. Importar un respaldo desde la bienvenida.
4. Hacer una sesión con palabras nuevas y repasos: presentación, guía, contorno, lienzo en blanco, pista, diccionario, cierre de la palabra y resumen.
5. Salir a media sesión.
6. Consultar los avances.
7. Cambiar el tema, el ritmo y el nivel de ayuda, y restablecer los ajustes.
8. Buscar una palabra y agregarla a mi estudio.

## 2. Pasada del asistente (Claude, Sonnet 5.5)
**Aviso:** esta pasada la hizo un asistente de IA, que no usa la app como un estudiante: la recorre con capturas de pantalla y con el código a la vista. Tiende a ver los problemas de consistencia y de texto, y a pasar por alto los de comprensión real (lo que alguien entiende la primera vez). Por eso no sustituye la pasada del autor ni la prueba con personas.

| ID | Pantalla | Heurística | Problema | Sev. | Recomendación | Estado |
|---|---|---|---|---|---|---|
| A-01 | Avances, Inicio, Bienvenida 2 | H2, H4 | Penpot dice «caracteres» («Caracteres aprendidos por nivel», «Últimos caracteres aprendidos», «Meta diaria de caracteres nuevos»), pero la app cuenta **palabras**: «4 de 150» son palabras de HSK 1, y 爸爸 es una palabra con dos caracteres. La cifra queda mal rotulada. HU-09 dice «palabras» | 3 | Decir «palabras» en los tres rótulos y proponer el cambio a Penpot. El botón «Aprender caracteres nuevos» (ADR-0026) no lleva cifra y se deja como está; el autor decide | Corregido en el sprint (propuesta n.º 20) |
| A-02 | Avances | H1, H6 | La cuadrícula de 30 días no dice qué columna es cada día de la semana; hay que contar para saber dónde está hoy | 2 | Poner las iniciales L M M J V S D sobre la cuadrícula, como en la previsión | Corregido en el sprint (cambio barato) |
| A-03 | Diálogo de salir | H2, H4 | «Te quedan solo 10 repasos» cuando lo que queda son palabras nuevas, que la barra superior llama «Aprendizaje» | 2 | «Te quedan solo 10 palabras». El texto es del autor (pedido n.º 12), así que no se cambia sin su visto bueno | Para el autor |
| A-04 | Sesión | H1 | La barra superior dice «1 / 30» con 10 palabras nuevas: cuenta ejercicios (ADR-0024), y alguien puede leerlo como 30 palabras | 2 | Probarlo con personas (tarea 4) antes de cambiarlo; el lector de pantalla ya oye «Ejercicio 1 de 30» | Para el autor |
| A-05 | Inicio | H2 | Después del primer uso, Inicio saluda con «Hola de nuevo», aunque sea la primera vez | 1 | «Hola» mientras no haya sesiones anteriores | Para el autor |
| A-06 | Bienvenida 2 | H8 | Las tarjetas de la meta repiten el número: «5» grande y «5» abajo | 1 | Abajo, «al día» (y «al día · sugerido») | Para el autor (es el diseño de Penpot) |
| A-07 | Instalación | H1 | Si el navegador no concede el almacenamiento persistente (lo común en Chromium antes de instalar), la pantalla dice que podría borrar los datos. Es cierto, pero llega justo después de la primera práctica | 1 | Mantenerlo: es la defensa de RNF-06. Revisarlo con la prueba de personas | Para el autor |
| A-08 | Ajustes | H2 | «Repetición · espaciado» es jerga de la repetición espaciada; sin la línea «N nuevas al día» no se entiende qué cambia | 1 | Se agregó la línea con las palabras nuevas por día. Considerar «Ritmo» como rótulo | Mitigado; rótulo para el autor |
| A-09 | Ficha | H3 | «Agregar a mi estudio» no se puede deshacer | 1 | Un «Quitar de mi estudio» mientras la palabra no se haya empezado | Para el autor |
| A-10 | Sesión | H10 | Las calificaciones (ADR-0023; revisado a cuatro niveles) solo se explican en el diálogo del diccionario y en el mensaje al terminar cada carácter | 1 | Revisarlo con personas: si la tarea 4 se entiende sin explicación, no hace falta más | Para el autor |

**Lo que se revisó y no tiene problemas a la vista:**
- **H3:** «Atrás» y «Saltar» en las tres pantallas, confirmación al salir, cancelar al restablecer y Escape en los diálogos.
- **H5:** el diccionario en la etapa evaluada pide confirmación, e importar fusiona sin borrar.
- **H7:** la búsqueda acepta `v` por ü.
- **H9:** el respaldo dañado dice «No se cambió nada».

## 3. Pasada del autor
Se llena con el mismo formato e IDs `E-01`, `E-02`, … sin mirar antes la sección 2, para que las dos pasadas sean independientes. La severidad se asigna por separado y, al juntar, se anota la mayor.

| ID | Pantalla | Heurística | Problema | Sev. | Recomendación | Estado |
|---|---|---|---|---|---|---|
| E-01 | | | | | | |

## 4. Consolidación
Pendiente de la pasada del autor. Al juntar se agrupan los problemas repetidos, se toma la severidad mayor y los de 3 o 4 entran al siguiente sprint.

## 5. Guion de la prueba con tres personas (Krug, 2014, cap. 9)
- **Participantes:** tres personas que estén aprendiendo chino o que quieran hacerlo, sin experiencia con MemoZi.
- **Duración:** unos 20 minutos por persona, la misma mañana.
- **Consentimiento** (Capítulo V de la tesis): se explica el propósito, se pide el consentimiento por escrito y no se graba el rostro. Si se graba, solo la pantalla y la voz, con permiso.
- **Equipo:** el teléfono del autor con la PWA recién instalada y sin datos. Una persona observa y anota, sin ayudar.

**Antes de empezar se lee:** «Estoy probando la aplicación, no a ti. Piensa en voz alta: di lo que buscas, lo que esperas y lo que te sorprende. Si te atoras, dime qué intentarías».

| # | Tarea (se lee tal cual) | Se observa |
|---|---|---|
| 1 | «Acabas de instalar esta app para aprender a escribir chino. Empieza a usarla.» | ¿Lee la bienvenida o la salta? ¿Entiende el nivel y la meta? ¿Logra el trazo de 一? |
| 2 | «Haz tu sesión de hoy.» | ¿Encuentra «Empezar sesión»? ¿Entiende la presentación, la guía y el contorno? ¿Qué cree que significa «1 / 30»? (A-04) |
| 3 | «No te acuerdas de cómo se escribe esta palabra. ¿Qué haces?» (en el lienzo en blanco) | ¿Usa Pista o Diccionario? ¿Entiende el aviso del diccionario? |
| 4 | «Tienes que irte ya.» | ¿Encuentra la X? ¿Qué entiende del diálogo? (A-03) |
| 5 | «¿Cuántas palabras llevas aprendidas?» | ¿Va a Avances? ¿Lee bien las cifras? (A-01) |
| 6 | «Pon la app en modo oscuro.» | ¿Encuentra Ajustes dentro de Cuenta? |

**Al final:** «¿Qué fue lo más confuso? ¿Qué cambiarías?». Los problemas se anotan con el mismo formato de la sección 3 (IDs `P-01`, …), con la tarea y la cita textual de la persona.

## Referencias
- Krug, S. (2014). *Don't make me think, revisited* (3.ª ed.). New Riders.
- Nielsen, J. (1994). Heuristic evaluation. En J. Nielsen y R. L. Mack (Eds.), *Usability inspection methods* (pp. 25-62). Wiley.
