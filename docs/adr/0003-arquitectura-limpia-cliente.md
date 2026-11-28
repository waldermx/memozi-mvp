# ADR-0003. Arquitectura limpia en el cliente

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El núcleo debe probarse sin navegador y sobrevivir a cambios de librerías (FSRS, IndexedDB, Hanzi Writer). Martin (2018, cap. 22) y Cockburn (2005) describen la regla de dependencias y la arquitectura hexagonal.

## Decisión
Dominio y casos de uso no importan nada externo. Se definen puertos para almacenamiento, contenido, reloj y planificador FSRS. Los adaptadores implementan esos puertos. Una prueba de arquitectura falla si un archivo de `src/domain` o `src/application` importa de `src/adapters` o `src/ui`, o cualquier paquete externo.

## Consecuencias
- Más interfaces que escribir.
- Pruebas rápidas del núcleo y sustitución sencilla del planificador o del almacenamiento.
