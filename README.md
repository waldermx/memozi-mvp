# MemoZi MVP

Aplicación web progresiva (PWA) para escribir caracteres chinos del nivel HSK 1 con repetición espaciada (FSRS). Funciona **sin cuenta, sin servidor y sin conexión** después de la primera carga. El estudiante escribe cada carácter con el dedo, y la aplicación califica el repaso a partir de los trazos.

> Estado: MVP en desarrollo. Lo implementado y lo pendiente está en [`docs/bitacora.md`](docs/bitacora.md).

## Requisitos

- Node.js 24 o superior, y npm.
- Para el extremo a extremo: Chromium y Firefox de Playwright (`npx playwright install chromium firefox`).
- Para regenerar el paquete de contenido: `unzip` en el sistema.

## Instalar

```bash
npm ci
```

## Probar

```bash
npm test              # pruebas unitarias e integración (Vitest)
npm run test:coverage # con cobertura del núcleo (umbral 90 %)
npm run test:e2e      # extremo a extremo (Playwright): Chromium, Firefox y Android emulado
npm run ci            # tipos, lint, pruebas con cobertura y licencias: lo que corre la integración continua
```

## Correr

```bash
npm run dev           # desarrollo, en http://localhost:5173
npm run build         # compila y genera la PWA en dist/
npm run preview       # sirve dist/ en http://localhost:4173
```

## Paquete de contenido HSK 1

```bash
npm run content:build
```

El script descarga las fuentes fijadas en `content/sources.json` (Make Me a Hanzi y CC-CEDICT), verifica su SHA-256 y genera `public/content/hsk1/`. Si una palabra no coincide con CC-CEDICT o a un carácter le faltan trazos, no escribe nada y termina con error. La tabla curada está en `content/data/hsk1.psv`.

## Estructura

```
src/
  domain/        Reglas puras: calificación, cola, sesión, repasos, respaldo, avances, búsqueda
  application/   Casos de uso y puertos (contenido, progreso, planificador, reloj)
  adapters/      FSRS (ts-fsrs), IndexedDB (idb), contenido, Hanzi Writer
  ui/            Pantallas y controlador de la sesión (DOM nativo)
  i18n/es.ts     Todos los textos de la interfaz
content/         Fuentes, tabla curada y generador del paquete HSK 1
public/content/  Paquete publicado (palabras, trazos y licencias)
tests/           unit, integration, architecture, e2e y fakes
docs/adr/        Registros de decisiones de arquitectura
docs/bitacora.md Bitácora del proceso, historia por historia
```

Regla de dependencias (ADR-0003): el dominio no importa nada externo; la aplicación solo importa el dominio y sus puertos. `tests/architecture` lo comprueba en cada prueba.

## Decisiones de arquitectura

Ver [`docs/adr/`](docs/adr/README.md). Las principales: local primero (ADR-0001), arquitectura limpia (ADR-0003), repasos inmutables (ADR-0004), calificación derivada del trazo (ADR-0005), FSRS-6 (ADR-0010).

## Licencias

- Código: AGPLv3 (ver `LICENSE`).
- Datos del paquete: Make Me a Hanzi (trazos bajo Arphic PL; diccionario bajo LGPL 3) y CC-CEDICT (CC BY-SA 4.0). Las definiciones en español son traducción propia a partir de CC-CEDICT y se publican con CC BY-SA 4.0. Ver `public/content/hsk1/licencias/`.

## Pendiente

Diseño visual en Penpot (la interfaz actual es provisional), medición de la latencia en un teléfono físico, APK con Capacitor, sitio de descarga, HSK 2 y 3, pronunciación. Ver la bitácora.
