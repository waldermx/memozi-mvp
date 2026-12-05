# ADR-0052. Controladores de la interfaz con dependencias explícitas

- **Estado:** Propuesta (implementada en el sprint 8; espera la ratificación del autor)
- **Fecha:** 2026-12-05
- **Precisa:** ADR-0003 (arquitectura limpia en el cliente) y ADR-0020 (componentes de Penpot en DOM nativo)
- **Origen:** hallazgo H-13 de la revisión del 2026-12-03

## Contexto
`startApp` (`src/ui/app.ts`) había crecido a 919 líneas dentro de un archivo de 1 011. Una sola clausura guardaba la navegación, la barra inferior, la bienvenida, el respaldo, los diálogos y la sesión por turnos. Compartían variables locales (`root`, `atras`, `mensajes`, el índice de palabras) y llamaban a `setTimeout`, a `performance.now` y a `window.matchMedia` directamente. Por eso la sesión, que es lo más delicado de la app (Figura 3, ADR-0024, HU-04, HU-05), solo se podía probar con Playwright. La revisión del 2026-12-03 lo marcó como el mayor riesgo de mantenimiento (H-13).

## Decisión
1. **Siete módulos en `src/ui/controladores/`**, cada uno con una función `crear…` que recibe sus dependencias en un objeto con tipo:

   | Módulo | Qué hace | Depende de |
   |---|---|---|
   | `contexto.ts` | Índice de palabras por id y niveles, piezas de una palabra, pronunciación y texto de «cuándo» | Catálogo, datos de caracteres, pronunciación, ajustes, reloj |
   | `apariencia.ts` | Tema, tamaño y movimiento guardados; vista previa en la bienvenida (ADR-0028) | Progreso, la raíz del documento, la preferencia de modo oscuro |
   | `navegacion.ts` | Pinta una pantalla con la barra inferior y fija Atrás (Figura 1, ADR-0033) | La raíz, `atras`, `mensajes`, los cuatro destinos |
   | `dialogos.ts` | Confirmación (ADR-0025), aprendizaje extra (ADR-0050) y ventana de trazos (ADR-0043) | El documento y el animador |
   | `respaldo.ts` | Exportar, origen de la importación, importar y aviso de 14 días (HU-12, Tabla 7) | Progreso, planificador, reloj, archivos, `mensajes` |
   | `bienvenida.ts` | Bienvenida, práctica guiada y sugerencia de instalar (HU-08, Figura 2) | Ajustes, apariencia, pantalla, respaldo, la sesión |
   | `sesion.ts` | La sesión por turnos: presentación, quiz por carácter, ficha, salida (Figura 3) | `StudyDeps`, el quiz, la espera y el reloj inyectados |

2. **`startApp` solo compone.** Crea los controladores en orden y conserva las cuatro pestañas (Inicio, Diccionario, Avances, Cuenta) con sus subpantallas. `app.ts` pasa de 1 011 a 369 líneas.
3. **Lo que no es determinista se inyecta.** La espera entre caracteres (`esperar`), el reloj de los tiempos de respuesta (`ahoraMs`), el quiz (`iniciarQuiz`), el animador (`montar`) y la preferencia de movimiento reducido. Así las pruebas corren en jsdom con un lienzo falso.
4. **La regla de capas no cambia.** Los controladores son parte de `src/ui`: importan `core`, `i18n` y otras vistas, nunca `src/adapters`.
5. **El comportamiento no cambia.** Las funciones se movieron casi literales; los nombres de los textos, los `id` del DOM y el orden de las llamadas son los mismos.

## Alternativas descartadas
- **Un enrutador o un framework (por ejemplo, Lit o Preact).** Cambia la forma de pintar en toda la app y no lo pide ningún requisito. Rompería los ADR-0012 y ADR-0020 (DOM nativo, sin framework).
- **Clases con estado.** Las funciones `crear…` con un objeto de dependencias bastan y siguen el estilo de los puertos de `src/application`.
- **Dejar `startApp` y probar solo con E2E.** Es lo que había; cada cambio en la sesión dependía de una corrida de 15 minutos en la PC.

## Consecuencias
- 62 pruebas unitarias nuevas en `tests/unit/ui/controladores/` (jsdom). Cubren la barra y Atrás, los diálogos, el respaldo con el planificador real, la bienvenida y la sesión: repaso, «No me lo sé», pausa entre caracteres, presentación, palabra conocida, salida por la X y por Atrás, y la práctica que no guarda repasos.
- La red de seguridad sigue siendo la suite E2E: debe pasar igual antes y después del cambio.
- Las pantallas de Diccionario, Avances y Cuenta siguen en `app.ts`. Si crecen, se pueden extraer con el mismo patrón.
