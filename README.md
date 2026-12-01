# MemoZi MVP

Aplicación web progresiva (PWA), también empaquetada como APK de Android, para escribir caracteres chinos de los niveles HSK 1 a 3 con repetición espaciada (FSRS). Funciona **sin cuenta, sin servidor y sin conexión** después de la primera carga. El estudiante escribe cada carácter con el dedo, y la aplicación califica el repaso a partir de los trazos.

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

## APK de Android (ADR-0033)

Requiere JDK 21 y el SDK de Android (`ANDROID_HOME`).

```bash
npm run apk:debug     # android/app/build/outputs/apk/debug/, appId com.gotreowen.memozi.depuracion
npm run apk:release   # versión de publicación firmada
```

La llave de publicación no está en el repositorio. `apk:release` firma solo si existen `MEMOZI_KEYSTORE`, `MEMOZI_KEYSTORE_PASSWORD`, `MEMOZI_KEY_ALIAS` y `MEMOZI_KEY_PASSWORD`; sin ellas el APK sale sin firmar.

## Mediciones

```bash
npm run medir:latencia  # HU-14: latencia del trazo en Chromium y Firefox, con freno de CPU
npm run medir:telefono  # RNF-02 y RNF-03 en un teléfono por USB, con el APK de depuración instalado
```

Los resultados están en [`docs/mediciones/`](docs/mediciones/).

## Paquete de contenido HSK 1 a 3

```bash
npm run content:build
```

El script descarga las fuentes fijadas en `content/sources.json` (Make Me a Hanzi, CC-CEDICT y las listas HSK de 2010 de complete-hsk-vocabulary), verifica su SHA-256 y genera `public/content/hsk1/` a `public/content/hsk3/`. Si una palabra no coincide con CC-CEDICT o a un carácter le faltan trazos, no escribe nada y termina con error. Las tablas curadas están en `content/data/`.

## Estructura

```
src/
  domain/        Reglas puras: calificación, cola, sesión, repasos, respaldo, avances, búsqueda
  application/   Casos de uso y puertos (contenido, progreso, planificador, reloj)
  adapters/      FSRS (ts-fsrs), IndexedDB (idb), contenido, Hanzi Writer
  ui/            Pantallas y controlador de la sesión (DOM nativo)
android/         Proyecto de Capacitor para el APK (generado con cap sync)
scripts/         Tokens de diseño, apoyo de las E2E y mediciones
  i18n/es.ts     Todos los textos de la interfaz
content/         Fuentes, tablas curadas y generador del paquete HSK 1 a 3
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
- Datos del paquete: Make Me a Hanzi (trazos bajo Arphic PL; diccionario bajo LGPL 3), CC-CEDICT (CC BY-SA 4.0) y complete-hsk-vocabulary (MIT). Las definiciones en español son traducción propia a partir de CC-CEDICT y se publican con CC BY-SA 4.0. Ver `public/content/hsk1/licencias/` (igual en cada nivel).

## Pendiente

Pronunciación con audio propio (la PWA usa la voz del sistema y el APK todavía no tiene voz), sitio de descarga y medición en un teléfono de gama baja. Ver [`docs/pendientes.md`](docs/pendientes.md) y la bitácora.
