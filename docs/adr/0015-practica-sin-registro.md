# ADR-0015. Practicar desde el diccionario no registra repasos

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
La ficha de una palabra permite practicar el carácter (HU-10). La Tabla 7 indica que la práctica no altera la programación, salvo que el estudiante agregue la palabra a su estudio.

## Decisión
La práctica desde la ficha recorre solo la etapa de lienzo y no llama a `recordWordOutcome`. No hay un botón para agregar palabras al estudio en el MVP (RF-21 queda fuera).

## Consecuencias
- Una práctica no suma a la racha ni cambia la fecha del próximo repaso.
- Si más adelante se agrega «estudiar esta palabra», requiere un ADR nuevo.
