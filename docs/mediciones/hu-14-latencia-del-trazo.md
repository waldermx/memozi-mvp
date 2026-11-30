# HU-14. Latencia del trazo (sprint 1)

**Criterio (Tabla 3):** «Existe una medición documentada del tiempo entre el fin del trazo y su resultado. La decisión queda registrada en el ADR-02».
**Umbral (RNF-02, Tabla 13):** resultado del trazo en 100 ms o menos en el teléfono Android de gama baja de referencia.

## Método
- **Cómo se corre.** Desde el sprint 4 la medición no entra en la corrida normal de las E2E: se corre a pedido con `npm run medir:latencia` (decisión del autor, para acortar la suite).
- **Marca del resultado.** El lienzo (`src/ui/escritura/hanzi-writer-quiz.ts`) llama a `performance.mark('memozi:resultado-trazo')` en `onCorrectStroke` y `onMistake`, que Hanzi Writer invoca en cuanto decide el resultado del trazo.
- **Instrumentación de la prueba** (`tests/e2e/latencia.spec.ts`):
  - Guarda el `timeStamp` del `pointerup`, que es la hora del evento de entrada.
  - Con un `PerformanceObserver` calcula dos tiempos:
    - **decisión** = marca − pointerup;
    - **fotograma** = primer `requestAnimationFrame` después de la marca − pointerup, cuando el resultado ya está listo para pintarse.
- **Muestra.** Tres rondas del carácter 八 (2 trazos cada una), dibujadas sobre sus medianas reales de Make Me a Hanzi.
- **Freno de CPU.** En Chromium se repite con la CPU frenada ×4 y ×6 (`Emulation.setCPUThrottlingRate`). Esto aproxima un teléfono de gama baja, pero no lo sustituye. Firefox no admite el freno.

## Resultados del 2026-11-30
Equipo: Fedora 44 en un Intel Celeron N4500 a 1,1 GHz (2 núcleos), un procesador de portátil de gama baja. Por eso el freno ×4 o ×6 sobre él es más severo que un teléfono de gama baja actual. Node 24, Playwright 1.65, Chromium y Firefox sin interfaz gráfica, compilación de producción servida con `vite preview`.

| Perfil | CPU | Decisión p50 | Decisión p95 | Fotograma p50 | Fotograma p95 |
|---|---|---|---|---|---|
| Chromium escritorio | ×1 | 10,8 ms | 22,9 ms | 58,0 ms | 78,1 ms |
| Chromium escritorio | ×4 | 40,8 ms | 47,9 ms | 93,4 ms | 108,9 ms |
| Chromium escritorio | ×6 | 69,7 ms | 93,3 ms | 129,9 ms | 178,5 ms |
| Chromium, Pixel 7 emulado | ×1 | 9,9 ms | 28,2 ms | 54,9 ms | 63,3 ms |
| Chromium, Pixel 7 emulado | ×4 | 34,6 ms | 75,4 ms | 119,2 ms | 139,7 ms |
| Chromium, Pixel 7 emulado | ×6 | 41,0 ms | 95,8 ms | 105,7 ms | 139,6 ms |
| Firefox escritorio | ×1 | 6,0 ms | 9,0 ms | 17,0 ms | 46,0 ms |

Una segunda corrida en el mismo equipo, con la misma muestra de 6 trazos, dio p95 de fotograma de 67 ms (×1), 189 ms (×4) y 132 ms (×6) en escritorio, y de 62, 142 y 246 ms en el Pixel 7 emulado. Con la CPU frenada ×6 la decisión llegó a un p95 de 118 ms. Con 6 trazos la dispersión es grande, por eso se midió también una muestra mayor en otro equipo.

### Muestra ampliada en un equipo de escritorio
Equipo: Intel Core i5-6500 a 3,2 GHz (4 núcleos), openSUSE Tumbleweed, el mismo Playwright. Diez rondas, 20 trazos por perfil (`MEMOZI_RONDAS=10`).

| Perfil | CPU | Decisión p50 | Decisión p95 | Fotograma p50 | Fotograma p95 |
|---|---|---|---|---|---|
| Chromium escritorio | ×1 | 2,9 ms | 14,5 ms | 26,3 ms | 30,7 ms |
| Chromium escritorio | ×4 | 10,1 ms | 42,6 ms | 29,4 ms | 66,5 ms |
| Chromium escritorio | ×6 | 15,4 ms | 33,4 ms | 40,9 ms | 80,5 ms |
| Chromium, Pixel 7 emulado | ×1 | 2,9 ms | 8,5 ms | 26,5 ms | 34,1 ms |
| Chromium, Pixel 7 emulado | ×4 | 8,5 ms | 18,4 ms | 27,6 ms | 35,6 ms |
| Chromium, Pixel 7 emulado | ×6 | 15,6 ms | 37,9 ms | 39,7 ms | 71,5 ms |
| Firefox escritorio | ×1 | 8,0 ms | 11,0 ms | 20,0 ms | 30,0 ms |

## Lectura
- **Sin freno**, el resultado está listo para pintarse en p95 ≤ 78 ms en ambos equipos y en todos los navegadores.
- **Con la CPU frenada:**
  - En el i5-6500, el fotograma cumple incluso a ×6 (p95 ≤ 81 ms).
  - En el Celeron N4500 a ×4 y ×6 pasa de 100 ms (p95 de 109 a 246 ms), y en una corrida también la decisión pasó de 100 ms a ×6.
- **Qué representa el freno.** Frenar seis veces un Celeron de 1,1 GHz deja una CPU más lenta que la de un teléfono Android de gama baja actual. Ese caso marca el límite inferior de la aproximación y no el teléfono de referencia.
- **Tiempo entre la decisión y el fotograma.** Sin freno, Chromium sin interfaz espera de 45 a 50 ms entre la decisión y el fotograma, mientras que Firefox espera unos 11 ms. Es probable que se deba a cómo Chromium sin interfaz programa los fotogramas cuando la entrada es sintética, así que estas cifras tienden a sobrestimar la latencia.
- **Conclusión.** La medición sintética no descarta las tecnologías web, pero sí avisa que, en un teléfono muy lento, el fotograma puede pasar del umbral.

## Pendiente
Falta medir en el teléfono Android de gama baja de referencia. No hubo un dispositivo conectado en el sprint 1 (`adb devices` vacío). La Tabla 14 prevé la prueba en el dispositivo físico en los sprints 1, 4 y 6, y esa medición decide si el ADR-0002 se mantiene. El protocolo es el mismo:
1. Conectar el teléfono con depuración USB.
2. Abrir la PWA en Chrome.
3. Repetir la prueba con `chrome://inspect` o con `adb` y Playwright para Android.
4. Anotar la marca del pointerup al fotograma.

La ejecución en el teléfono también comprueba la calidad del trazo: que la tinta siga al dedo y que no haya saltos al dibujar.
