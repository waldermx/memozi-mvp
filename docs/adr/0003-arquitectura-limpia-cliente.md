# ADR-0003. Arquitectura limpia en el cliente

- **Estado:** Aceptada
- **Fecha:** 2026-11-27

## Contexto
El núcleo debe probarse sin navegador y sobrevivir a cambios de librerías (FSRS, IndexedDB, Hanzi Writer). Martin (2018, cap. 22) y Cockburn (2005) describen la regla de dependencias y la arquitectura hexagonal.

## Decisión
Dominio y casos de uso no importan nada externo. Se definen puertos para almacenamiento, contenido, reloj y planificador FSRS. Los adaptadores implementan esos puertos. Una prueba de arquitectura falla si un archivo de `src/domain` o `src/application` importa de `src/adapters` o `src/ui`, o cualquier paquete externo.

### Revisión del 2026-11-30 (sprint 1)
La prueba solo vigilaba el núcleo, y la interfaz importaba el envoltorio de Hanzi Writer desde `src/adapters/writing`. En la Figura 6 de la especificación (§4.2), el lienzo forma parte de la interfaz, un adaptador de entrada. La regla ahora cubre todas las capas:

| Capa | Puede importar |
|---|---|
| `src/domain` | solo `src/domain` |
| `src/application` | `src/domain`, `src/application` |
| `src/ui` (incluye el lienzo) | núcleo, `src/ui`, `src/i18n`, paquetes de interfaz |
| `src/adapters` (salida) | núcleo, `src/adapters`, paquetes externos |
| `src/main.ts` | todo (raíz de composición) |

El envoltorio de Hanzi Writer pasó a `src/ui/escritura/`. El cargador de trazos pasó a `src/adapters/content/` e implementa el puerto `StrokeSource`.

## Consecuencias
- Más interfaces que escribir.
- Pruebas rápidas del núcleo y sustitución sencilla del planificador o del almacenamiento.
