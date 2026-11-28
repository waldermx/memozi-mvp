# ADR-0007. Sincronización por unión de repasos

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
La regla «la última escritura gana» pierde datos (Kleppmann, 2017, p. 173). Se implementa en la fase de suscripción; el formato y la fusión se diseñan desde ahora para el respaldo por archivo (HU-12).

## Decisión
La fusión une los conjuntos de repasos por identificador: es idempotente y conmutativa. Después cada dispositivo ordena los repasos de cada tarjeta por fecha y los recalcula con FSRS. Los ajustes son la única excepción y usan el cambio más reciente por campo.

## Consecuencias
- Protocolo simple. Depende del reloj del dispositivo para ordenar; el efecto se limita a la programación de una tarjeta y se corrige con los repasos siguientes.
