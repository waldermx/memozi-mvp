# RNF-02 y RNF-03 en el teléfono (sprint 6)

**Umbrales (Tabla 13):**
- **RNF-02.** El resultado del trazo llega en 100 ms o menos en el teléfono Android de gama baja de referencia.
- **RNF-03.** La interfaz responde en 400 ms o menos y la app arranca en frío en 3 s o menos.

**Criterio de HU-14 (Tabla 3):** «existe una medición documentada del tiempo entre el fin del trazo y su resultado». La medición sintética del sprint 1 está en `hu-14-latencia-del-trazo.md`. Esta es la medición en el dispositivo físico que preveía la Tabla 14.

## Equipo
| Dato | Valor |
|---|---|
| Teléfono | POCO X7 Pro (2412DPC0AG), MediaTek Dimensity 8400 (MT6899, núcleo mayor a 3,25 GHz), 12 GB de RAM |
| Sistema | Android 16 (HyperOS), letra del sistema al 130 % |
| WebView | Android System WebView 157.0.8103.50 |
| App | APK de depuración de MemoZi 0.1.0 (Capacitor 9, ADR-0033), commit `a561763` |

**Desviación (decisión del autor, sprint 6):** este teléfono **no es de gama baja**, sino de gama media alta. Para acercarse a un teléfono de gama baja, la medición se repite con la CPU frenada ×4 y ×6 (`Emulation.setCPUThrottlingRate`). El freno solo alarga el trabajo de JavaScript, el estilo y el diseño del WebView. No reproduce una GPU más lenta, menos memoria ni un almacenamiento más lento, así que es una aproximación y no sustituye al teléfono de referencia.

## Método
- **Script:** `npm run medir:telefono` (`scripts/medir/telefono.ts`). Se conecta por CDP al WebView del APK de depuración, que convive con el de publicación con otro appId (`com.gotreowen.memozi.depuracion`).
- **Arranque en frío:** se usa `am start -W` (TotalTime), que va de lanzar la actividad a su primer fotograma. Se repite cinco veces, cerrando la app antes con `force-stop`.
- **Trazo.** Se dibuja 八 (2 trazos) sobre sus medianas con `adb shell input motionevent`. Estos eventos táctiles pasan por la entrada real de Android, no por CDP.
  - La latencia se mide desde el `timeStamp` del `pointerup`.
  - **Decisión:** hasta la marca `memozi:resultado-trazo`.
  - **Fotograma:** hasta el primer `requestAnimationFrame` posterior a la marca.
  - Son las mismas definiciones que `tests/e2e/latencia.spec.ts`.
  - Se hicieron 10 rondas, es decir, 20 trazos por nivel de freno.
- **Respuesta de la interfaz:** se mide desde el `timeStamp` del clic hasta el fotograma en que la pantalla nueva ya está en el DOM. Se midieron cinco transiciones:

  | Transición | Muestras por nivel de freno |
  |---|---|
  | Inicio → lienzo de repaso | 10 |
  | «Continuar» → resumen | 10 |
  | Pestaña Diccionario | 3 |
  | Pestaña Avances | 3 |
  | Pestaña Inicio | 3 |

## Resultados del 2026-12-01

**Arranque en frío:**
- p50 528 ms, p95 583 ms (n = 5) hasta el primer fotograma de la actividad.
- El first-contentful-paint del WebView llega 264 ms después del inicio de la navegación.
- El APK de publicación, medido el mismo día, arrancó en 0,86 s (`hu-13-apk.md`).

| CPU | Trazo, decisión p95 | Trazo, fotograma p50 | Trazo, fotograma p95 (máx.) |
|---|---|---|---|
| ×1 | 11 ms | 19 ms | 25 ms (25) |
| ×4 | 25 ms | 35 ms | 59 ms (59) |
| ×6 | 28 ms | 53 ms | 63 ms (63) |

| CPU | Inicio → lienzo p95 | Continuar → resumen p95 | Diccionario máx. | Avances máx. | Inicio máx. |
|---|---|---|---|---|---|
| ×1 | 28 ms | 44 ms | 72 ms | 69 ms | 88 ms |
| ×4 | 59 ms | 90 ms | 148 ms | 110 ms | 136 ms |
| ×6 | 92 ms | 146 ms | 115 ms | 158 ms | 178 ms |

## Lectura
- **RNF-02 se cumple con holgura.**
  - Sin freno, el resultado del trazo está listo para pintarse en un p95 de 25 ms. Con la CPU frenada ×6 sube a 63 ms, frente a un umbral de 100 ms.
  - El dato confirma el ADR-0002 (tecnologías web con Hanzi Writer) en un teléfono real.
  - La latencia del panel táctil, anterior al evento, no entra en la cifra: el reloj arranca en el `timeStamp` del `pointerup` que entrega Android.
- **RNF-03 se cumple con holgura.**
  - El cambio de pantalla más lento fue 178 ms, en la pestaña Inicio a ×6, frente a un umbral de 400 ms.
  - El arranque en frío fue de 0,5 a 0,9 s, frente a un umbral de 3 s.
- **Comparación con la medición sintética del sprint 1.** El teléfono sin freno es más rápido que el i5-6500 de escritorio. Con freno ×6 queda muy por debajo del Celeron N4500, que a ×6 pasaba de 100 ms. Era de esperar: aquel caso marcaba el límite inferior de la aproximación.
- **Lo que no mide:**
  - un teléfono de gama baja real;
  - la PWA en Chrome para Android: el WebView del APK usa el mismo motor (Chromium 157), pero no se midió en el navegador;
  - Firefox para Android.

  Para cerrar RNF-02 sin la desviación hace falta un teléfono de gama baja, por ejemplo uno con 3 o 4 GB de RAM y un procesador de entrada.
