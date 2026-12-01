# Registros de decisiones de arquitectura (ADR)

Cada decisión vive en un archivo propio con el formato de Richards y Ford (2020, pp. 285-286):
título, estado, contexto, decisión y consecuencias. Estados posibles: propuesta, aceptada, sustituida.
Una decisión sustituida conserva su archivo y apunta a la que la reemplaza.

| ADR | Título | Estado |
|---|---|---|
| [0001](0001-local-primero.md) | Local primero | Aceptada |
| [0002](0002-tecnologias-web-capacitor.md) | Tecnologías web empaquetadas con Capacitor | Aceptada con condición (medir en el teléfono) |
| [0003](0003-arquitectura-limpia-cliente.md) | Arquitectura limpia en el cliente | Aceptada |
| [0004](0004-repasos-inmutables.md) | Repasos inmutables y estado derivado | Aceptada |
| [0005](0005-calificacion-derivada-del-trazo.md) | Calificación derivada del trazo | Aceptada |
| [0006](0006-contenido-versionado-aparte.md) | Contenido versionado aparte del código | Aceptada |
| [0007](0007-sincronizacion-union-de-repasos.md) | Sincronización por unión de repasos | Aceptada |
| [0008](0008-netlify-y-vps-con-suscripcion.md) | Netlify primero y VPS con la suscripción | Aceptada |
| [0009](0009-sin-analitica-ni-rastreo.md) | Sin analítica ni rastreo | Aceptada |
| [0010](0010-version-fsrs-6.md) | Versión del algoritmo: FSRS-6 mediante la API heredada de ts-fsrs | Aceptada |
| [0011](0011-ritmos-y-lecciones-provisionales.md) | Ritmos de estudio y lecciones de 10 palabras (provisionales) | Propuesta; los ritmos los fija la 0028 |
| [0012](0012-interfaz-sin-framework.md) | Interfaz en TypeScript con DOM nativo, sin framework | Sustituida por la 0020 |
| [0013](0013-fuentes-del-contenido-fijadas.md) | Fuentes del contenido fijadas por commit y SHA-256 | Aceptada |
| [0014](0014-pwa-con-paquete-precacheado.md) | PWA con el paquete completo precacheado | Aceptada |
| [0015](0015-practica-sin-registro.md) | Practicar desde el diccionario no registra repasos | Aceptada |
| [0016](0016-respaldo-validado-por-codigos.md) | Respaldo validado antes de escribir, con códigos de error | Aceptada |
| [0017](0017-vencimiento-por-dia-local.md) | Vencimiento por día local | Aceptada |
| [0018](0018-etapa-de-ayuda-derivada.md) | Etapa de ayuda derivada de los repasos | Propuesta |
| [0019](0019-contenido-hsk-2-y-3.md) | Contenido de HSK 2 y 3 con el mismo proceso y glosas en borrador | Aceptada |
| [0020](0020-componentes-de-penpot-en-dom-nativo.md) | Componentes de Penpot en DOM nativo con tokens generados | Aceptada |
| [0021](0021-ayudas-del-lienzo.md) | Ayudas del lienzo: presentación, deshacer y ver trazos | Propuesta; reglas 3 a 5 sustituidas por la 0025 |
| [0022](0022-mensajes-como-toast-fijo.md) | Mensajes como toast fijo, fuera del flujo de la pantalla | Propuesta |
| [0023](0023-calificacion-con-pista-y-diccionario.md) | Calificación en tres niveles: pocos errores o una pista dan «difícil»; varios errores o el diccionario, «otra vez» | Aceptada |
| [0024](0024-cola-intercalada-por-etapas.md) | Cola intercalada: cada etapa es un turno | Aceptada |
| [0025](0025-herramientas-del-lienzo-pista-y-diccionario.md) | Herramientas del lienzo: Ver trazos con ayuda a la vista, Pista y Diccionario | Aceptada con un cambio: Ver trazos repite el contorno |
| [0026](0026-cupo-diario-de-palabras-nuevas.md) | Cupo diario de palabras nuevas | Aceptada |
| [0027](0027-politica-de-seguridad-de-contenido.md) | Política de seguridad de contenido en index.html | Aceptada |
| [0028](0028-ajustes-y-punto-de-partida.md) | Ajustes de Penpot y punto de partida por nivel | Aceptada con un cambio: sin nivel de ayuda |
| [0029](0029-voz-local-del-sistema.md) | Pronunciación con una voz local del sistema | Propuesta |
| [0030](0030-actualizacion-de-la-pwa-sin-cortar-la-sesion.md) | Actualización de la PWA sin cortar la sesión | Propuesta |
| [0031](0031-racha-prevision-y-aciertos.md) | Avances por nivel, racha, previsión y aciertos | Propuesta |
| [0032](0032-busqueda-y-agregar-a-mi-estudio.md) | Búsqueda con ü y relevancia, y «agregar a mi estudio» | Propuesta |
| [0033](0033-apk-con-capacitor.md) | APK con Capacitor: lo que cambia dentro de la WebView | Propuesta |
| [0034](0034-avance-que-no-se-pierde.md) | El avance de una palabra nueva no se pierde al cerrar la app | Aceptada (pedido n.º 29) |
| [0035](0035-copia-fijada-de-cc-cedict.md) | Copia fijada de CC-CEDICT en el repositorio (revisa el ADR-0013) | Propuesta |
