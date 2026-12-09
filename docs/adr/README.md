# Registros de decisiones de arquitectura (ADR)

Cada decisión vive en un archivo propio con el formato de Richards y Ford (2020, pp. 285-286):
título, estado, contexto, decisión y consecuencias. Estados posibles: propuesta, aceptada, sustituida
(entera o en parte) y reservada. Una decisión sustituida conserva su archivo y apunta a la que la
reemplaza. «Propuesta (implementada; espera ratificación)» marca los ADR que ya están en el código pero que
el autor no ha aceptado. Al cerrar el sprint 7 se habían marcado «Aceptada» por estar implementados;
el 2026-12-05 volvieron a «Propuesta», porque aceptar es una decisión del autor (N-06 de la revisión
del 2026-12-04).

Este índice se regenera completo a partir de la primera línea y del estado de cada archivo.

| ADR | Título | Estado |
|---|---|---|
| [0001](0001-local-primero.md) | Local primero | Aceptada |
| [0002](0002-tecnologias-web-capacitor.md) | Tecnologías web empaquetadas con Capacitor | Aceptada con condición (medir en el teléfono) |
| [0003](0003-arquitectura-limpia-cliente.md) | Arquitectura limpia en el cliente | Aceptada |
| [0004](0004-repasos-inmutables.md) | Repasos inmutables y estado derivado | Aceptada |
| [0005](0005-calificacion-derivada-del-trazo.md) | Calificación derivada del trazo | Aceptada |
| [0006](0006-contenido-versionado-aparte.md) | Contenido versionado aparte del código | Aceptada |
| [0007](0007-sincronizacion-union-de-repasos.md) | Sincronización por unión de repasos | Aceptada |
| [0008](0008-netlify-y-vps-con-suscripcion.md) | Netlify primero y VPS con la suscripción | Aceptada; la suscripción queda como trabajo futuro (0053) |
| [0009](0009-sin-analitica-ni-rastreo.md) | Sin analítica ni rastreo | Aceptada |
| [0010](0010-version-fsrs-6.md) | Versión del algoritmo: FSRS-6 mediante la API heredada de ts-fsrs | Aceptada |
| [0011](0011-ritmos-y-lecciones-provisionales.md) | Ritmos de estudio y lecciones de 10 palabras (valores provisionales) | Propuesta (implementada; espera ratificación); sustituida por la 0028 (ritmos) y la 0038 (lecciones) |
| [0012](0012-interfaz-sin-framework.md) | Interfaz en TypeScript con DOM nativo, sin framework | Sustituida por la 0020 |
| [0013](0013-fuentes-del-contenido-fijadas.md) | Fuentes del contenido fijadas por commit y SHA-256 | Aceptada |
| [0014](0014-pwa-con-paquete-precacheado.md) | PWA con el paquete completo precacheado | Aceptada; revisada por la 0041 (audio de HSK 4 a 6 fuera de la precaché) |
| [0015](0015-practica-sin-registro.md) | Practicar desde el diccionario no registra repasos | Aceptada |
| [0016](0016-respaldo-validado-por-codigos.md) | Respaldo validado antes de escribir, con códigos de error | Aceptada; revisada el 2026-12-03 |
| [0017](0017-vencimiento-por-dia-local.md) | Vencimiento por día local | Aceptada; su excepción de minutos la sustituye la 0047 |
| [0018](0018-etapa-de-ayuda-derivada.md) | Etapa de ayuda derivada de los repasos | Propuesta (implementada; espera ratificación) |
| [0019](0019-contenido-hsk-2-y-3.md) | Contenido de HSK 2 y 3 con el mismo proceso y glosas en borrador | Aceptada; glosas de HSK 2 y 3 en revisión |
| [0020](0020-componentes-de-penpot-en-dom-nativo.md) | Componentes de Penpot en DOM nativo con tokens generados | Aceptada |
| [0021](0021-ayudas-del-lienzo.md) | Ayudas del lienzo: presentación, deshacer y ver trazos | Propuesta (implementada; espera ratificación); reglas 3 a 5 sustituidas por la 0025 |
| [0022](0022-mensajes-como-toast-fijo.md) | Mensajes como toast fijo, fuera del flujo de la pantalla | Propuesta (implementada; espera ratificación) |
| [0023](0023-calificacion-con-pista-y-diccionario.md) | Calificación automática de trazos en cuatro niveles | Aceptada; revisada el 2026-12-02 (pedido n.º 36) |
| [0024](0024-cola-intercalada-por-etapas.md) | Cola intercalada: cada etapa es un turno | Aceptada |
| [0025](0025-herramientas-del-lienzo-pista-y-diccionario.md) | Herramientas del lienzo: Ver trazos con ayuda a la vista, Pista y Diccionario | Aceptada con un cambio: Ver trazos repite el contorno |
| [0026](0026-cupo-diario-de-palabras-nuevas.md) | Cupo diario de palabras nuevas | Aceptada |
| [0027](0027-politica-de-seguridad-de-contenido.md) | Política de seguridad de contenido en index.html | Aceptada |
| [0028](0028-ajustes-y-punto-de-partida.md) | Ajustes de Penpot y punto de partida por nivel | Aceptada con un cambio: sin nivel de ayuda |
| [0029](0029-voz-local-del-sistema.md) | Pronunciación con una voz local del sistema | Propuesta (implementada; espera ratificación); alternativa a la 0036 |
| [0030](0030-actualizacion-de-la-pwa-sin-cortar-la-sesion.md) | Actualización de la PWA sin cortar la sesión | Propuesta (implementada; espera ratificación) |
| [0031](0031-racha-prevision-y-aciertos.md) | Avances por nivel, racha, previsión y aciertos | Propuesta (implementada; espera ratificación); puntos 3 a 5 revisados por la 0049 |
| [0032](0032-busqueda-y-agregar-a-mi-estudio.md) | Búsqueda con ü y relevancia, y «agregar a mi estudio» | Propuesta (implementada; espera ratificación) |
| [0033](0033-apk-con-capacitor.md) | APK con Capacitor: lo que cambia dentro de la WebView | Propuesta (implementada; espera ratificación), salvo identificador y firma |
| [0034](0034-avance-que-no-se-pierde.md) | El avance de una palabra nueva no se pierde al cerrar la app | Aceptada (pedido n.º 29); detalles en revisión |
| [0035](0035-copia-fijada-de-cc-cedict.md) | Copia fijada de CC-CEDICT en el repositorio | Propuesta (implementada; espera ratificación) |
| [0036](0036-audio-grabado-de-audio-cmn.md) | Pronunciación con grabaciones libres de audio-cmn | Aceptada; falta la escucha del autor (regla 4) |
| [0037](0037-hsk-4-a-6-con-descarga-por-nivel.md) | HSK 4 a 6 con descarga por nivel | Aceptada y revisada por la 0041 (sin descarga por nivel) |
| [0038](0038-lecciones-por-tema-del-standard-course.md) | Lecciones por tema guiadas por el HSK Standard Course | Aceptada; falta la muestra del asesor de contenido |
| [0039](0039-ficha-con-radical-y-origen.md) | Ficha con el radical, su significado y el «Origen» del carácter | Aceptada |
| [0040](0040-reservada.md) | Reservada: tableta y escritorio como en Penpot | Reservada (sin decisión) |
| [0041](0041-hsk-4-a-6-integrados-desde-la-instalacion.md) | HSK 4 a 6 integrados desde la instalación | Aceptada |
| [0042](0042-niveles-en-la-practica.md) | Niveles en la práctica en lugar del nivel de las palabras nuevas | Aceptada |
| [0043](0043-ficha-con-nivel-y-trazos-en-ventana.md) | La ficha dice su nivel y los trazos se ven en una ventana | Aceptada |
| [0044](0044-no-me-lo-se-en-los-repasos.md) | Botón «No me lo sé» en los repasos | Aceptada |
| [0045](0045-retencion-objetivo-85.md) | Retención objetivo de FSRS en 0,85, con versión del planificador y recálculo al arrancar | Aceptada; versión y recálculo desde el 2026-12-03 |
| [0046](0046-palabras-conocidas-y-ficha.md) | Palabras conocidas y ficha durante el estudio | Propuesta (implementada; espera ratificación) |
| [0047](0047-repasos-por-dia-local.md) | Disponibilidad de los repasos por día local | Propuesta (implementada; espera ratificación) |
| [0048](0048-significado-del-caracter.md) | El significado del carácter por separado en la ficha | Aceptada |
| [0049](0049-avances-con-la-mirada-de-anki.md) | Avances con la mirada de las estadísticas de Anki | Propuesta (implementada; espera ratificación) |
| [0050](0050-aprendizaje-extra-sin-tope.md) | Aprendizaje extra con cantidad libre y sin tope diario | Aceptada al cerrar el sprint 7; la Tabla 9 de la tesis se alineó el 2026-12-04 |
| [0051](0051-contenido-escrito-con-ia-visible.md) | El contenido escrito con IA se muestra, se marca y espera revisión humana | Propuesta (implementada; espera ratificación) |
| [0052](0052-controladores-de-la-interfaz.md) | Controladores de la interfaz con dependencias explícitas | Propuesta (implementada en el sprint 8) |
| [0053](0053-plan-de-pago-trabajo-futuro.md) | Plan de pago: trabajo futuro condicionado a la adopción | Aceptada |
| [0054](0054-logotipo-definitivo.md) | Logotipo definitivo: MEMO y el carácter 记 que también se lee «Zi» | Aceptada |
