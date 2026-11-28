# ADR-0002. Tecnologías web empaquetadas con Capacitor

- **Estado:** Propuesta (se confirma o se sustituye con la medición de HU-14 en el sprint 1)
- **Fecha:** 2026-11-27

## Contexto
Hanzi Writer es una librería de JavaScript. Hay un solo desarrollador y se quieren Android y PWA con el mismo código (RNF-08).

## Decisión
TypeScript y tecnologías web. Capacitor para generar el APK (sprint 6). Ionic solo si sus componentes ahorran trabajo real; no es requisito.

## Consecuencias
- Un solo código para dos plataformas.
- Posible retraso del trazo en la vista web. Se mide en HU-14 contra el umbral de 100 ms del RNF-02. Si no se cumple, esta decisión se sustituye por otra y el registro lo refleja.
