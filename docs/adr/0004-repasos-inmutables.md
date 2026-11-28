# ADR-0004. Repasos inmutables y estado derivado

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
Se necesita historial completo para ajustar FSRS después, corregir errores de cálculo y sincronizar sin conflictos. Kleppmann (2017, p. 457) describe el abastecimiento de eventos.

## Decisión
Cada repaso se agrega con un identificador único (UUID) y nunca se modifica ni se borra. El estado de la tarjeta (estabilidad, dificultad, vencimiento) se guarda solo como resultado que puede recalcularse aplicando FSRS a sus repasos en orden.

## Consecuencias
- Más almacenamiento, pero pequeño.
- Hay que recalcular al importar o sincronizar.
