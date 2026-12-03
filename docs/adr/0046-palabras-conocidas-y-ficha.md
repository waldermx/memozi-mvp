# ADR-0046: palabras conocidas y ficha durante el estudio

## Decisión

- En la presentación de una palabra nueva, «Ya me lo sé» permite confirmar que se omitan las etapas de aprendizaje. Se programa un repaso con FSRS usando la calificación inicial `easy`, sin atribuirle un intento escrito al estudiante.
- Para reconstruir la tarjeta al importar respaldos, se conserva el evento con `origen: omitida`. Este evento no cuenta como acierto, actividad, racha ni palabra empezada en el cupo diario. El formato de respaldo pasa a la versión 4; se siguen leyendo las versiones 1 y 2, y una versión anterior de la aplicación no puede importar la 4. La 3 queda reservada sin uso: el ADR-0023 revisado la anunció, pero ninguna compilación la produjo. Desde la revisión del 2026-12-03 (H-10), la versión 4 también lleva las palabras agregadas (`addedWords`, ADR-0032) y las etapas de las palabras nuevas (`learningStages`, ADR-0034); un archivo 4 sin esos campos se lee con las listas vacías.
- La ficha del diccionario accesible desde el ejercicio incluye los datos disponibles de los caracteres, radicales y origen. «Ver trazos» está debajo de esos datos y abre una ventana con animación y cuadros del orden. Los cuadros ya no aparecen permanentemente en la ficha ni en la presentación. En la presentación de aprendizaje se muestran radical y origen y se anima el carácter, respetando la preferencia de movimiento reducido. Se conserva la herramienta del lienzo de las etapas de aprendizaje.
- Al mostrarse una palabra en la sesión se intenta reproducir su audio si está activado y disponible; el navegador puede impedir la reproducción automática. La cuadrícula del lienzo usa cuatro cuadrantes más visibles. La calificación muestra únicamente «Excelente», «Bien», «Difícil» u «Otra vez».

## Verificación pendiente

Ejecutar las pruebas automatizadas en la PC de casa y comprobar audio, cuadrícula, diálogos y navegación en un teléfono físico.
