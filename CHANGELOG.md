# Changelog

Todos los cambios notables de este proyecto se documentan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Sin publicar]

### Añadido
- Núcleo: calificación derivada del trazo (Tabla 6), cola de sesión (HU-03), sesión con «otra vez» al final de la cola (HU-04, HU-07), fusión de repasos por identificador (ADR-0004, ADR-0007), avances (HU-09), búsqueda (HU-10) y respaldo con validación (HU-12).
- Planificador FSRS-6 detrás de un puerto (ADR-0003, ADR-0010).
- Progreso en IndexedDB que persiste entre aperturas (HU-05, RNF-06).
- Paquete HSK 1 generado y verificado desde Make Me a Hanzi y CC-CEDICT: 150 palabras, 15 lecciones, 178 caracteres (HU-15, ADR-0013).
- Interfaz en español: bienvenida con práctica guiada (HU-08), inicio, sesión con tres etapas en palabras nuevas, resumen, diccionario, ficha, avances, ajustes y respaldo.
- PWA instalable con todo el contenido precacheado para funcionar sin conexión (HU-06, ADR-0014).
- Pruebas: Vitest (unitarias, integración y de arquitectura) con cobertura del núcleo de 90 % o más, y Playwright en Chromium, Firefox y Android emulado.
- Integración continua: tipos, lint, pruebas, licencias y extremo a extremo (`npm run ci`, `.github/workflows/ci.yml`).
- Dieciséis decisiones de arquitectura documentadas en `docs/adr/` (ADR-0001 a ADR-0016).

### Pendiente
- Diseño visual desde Penpot (la interfaz es provisional, ADR-0012).
- Medición de la latencia del trazo en un teléfono físico (HU-14, ADR-0002).
- APK con Capacitor (HU-13), sitio de descarga (HU-17), HSK 2 y 3 (RF-15), pronunciación (HU-18).
