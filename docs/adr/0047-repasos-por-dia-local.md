# ADR-0047: disponibilidad de repasos por día local

## Decisión

Una palabra repasada o marcada como conocida no vuelve a estar disponible hasta el día local siguiente. Los pasos de aprendizaje y reaprendizaje de FSRS pueden ser de minutos, pero no crean otra sesión el mismo día. «Otra vez» sigue repitiéndose dentro de la sesión activa; si se interrumpe, el último intento «otra vez» queda pendiente hasta aprobarse.

No se modifican las tarjetas ni los eventos de FSRS: la cola, la ficha y las estadísticas calculan la fecha disponible como el máximo entre el vencimiento de FSRS y el inicio del día posterior al último repaso, excepto si el último intento quedó en «otra vez». Esto también corrige las tarjetas ya guardadas. Los vencimientos de cualquier etapa están disponibles desde el inicio de su día local; la interfaz muestra el día, no una hora.

Esta decisión sustituye la excepción de minutos del ADR-0017. El bloque adicional de palabras nuevas sigue siendo opcional y explícito.

## Verificación pendiente

Ejecutar las pruebas en la PC de casa y comprobar el cambio de día y la sesión terminada.
