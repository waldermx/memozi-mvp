# ADR-0002. Tecnologías web empaquetadas con Capacitor

- **Estado:** Aceptada con condición (sprint 1); se confirma o se sustituye con la medición en el teléfono de referencia
- **Fecha:** 2026-11-27

## Contexto
Hanzi Writer es una librería de JavaScript. Hay un solo desarrollador y se quieren Android y PWA con el mismo código (RNF-08).

## Decisión
TypeScript y tecnologías web. Capacitor para generar el APK (sprint 6). Ionic solo si sus componentes ahorran trabajo real; no es requisito.

## Consecuencias
- Un solo código para dos plataformas.
- Posible retraso del trazo en la vista web. Se mide en HU-14 contra el umbral de 100 ms del RNF-02. Si no se cumple, esta decisión se sustituye por otra y el registro lo refleja.

## Medición de HU-14 (2026-11-30)
Ver `docs/mediciones/hu-14-latencia-del-trazo.md`.
- **Sin freno de CPU**, el resultado del trazo está listo para pintarse en p95 ≤ 78 ms en Chromium (escritorio y Pixel 7 emulado) y en Firefox.
- **Con la CPU frenada ×4 y ×6**, la decisión de Hanzi Writer sigue por debajo de 100 ms (p95 ≤ 96 ms), pero el fotograma llega en p95 entre 109 y 179 ms.

**Decisión:** se mantienen las tecnologías web, porque la evidencia disponible no justifica reescribir el trazo de forma nativa. La condición es medir en el teléfono Android de gama baja de referencia (Tabla 14). Si ahí el p95 del fotograma pasa de 100 ms, la primera respuesta será aligerar el lienzo:
- quitar `highlightOnComplete`;
- reducir la resolución del SVG;
- evitar el trabajo de la interfaz durante el trazo.

Solo si eso no basta, este ADR se sustituye.
