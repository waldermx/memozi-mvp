# ADR-0014. PWA con el paquete completo precacheado

- **Estado:** Aceptada; **revisada** por el [ADR-0041](0041-hsk-4-a-6-integrados-desde-la-instalacion.md): el audio de HSK 4 a 6 ya no se precachea, se guarda en caché la primera vez que suena (N-12 de la revisión del 2026-12-04).
- **Fecha:** 2026-11-27

## Contexto
RNF-01 exige que, tras la primera carga, todo el recorrido funcione sin red. El paquete de contenido pesa unos 800 KB, sobre todo por los trazos.

## Decisión
`vite-plugin-pwa` genera el service worker y el manifiesto. El precaché incluye la aplicación y todo el paquete `public/content/hsk1/`. El manifiesto está en español con iconos de 192 y 512 px. No se usa ningún servicio de terceros (RNF-05).

## Consecuencias
- La primera carga descarga unos 900 KB; las siguientes son locales.
- El modo sin conexión se prueba en el extremo a extremo (`tests/e2e/sin-conexion.spec.ts`).
- La instalación en Android no se verificó en un teléfono físico (pendiente).
