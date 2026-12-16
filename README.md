# MemoZi MVP

Aplicación web progresiva (PWA), también empaquetada como APK de Android, para escribir caracteres chinos de los niveles HSK 1 a 6 con repetición espaciada (FSRS). Funciona **sin cuenta, sin servidor y sin conexión** después de la primera carga. El estudiante escribe cada carácter con el dedo, y la aplicación califica el repaso a partir de los trazos.

> Estado: versión alpha `0.1.0-alpha.1` (2026-12-05). Qué incluye y sus limitaciones: [`docs/release-0.1.0-alpha.1.md`](docs/release-0.1.0-alpha.1.md). Lo implementado y lo pendiente está en [`docs/trazabilidad.md`](docs/trazabilidad.md) y [`docs/pendientes.md`](docs/pendientes.md).
>
> Publícala y pruébala sin instalar nada: <https://memozi.gotreowen.com/> (la PWA compilada).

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
npm run test:coverage # con cobertura del núcleo: dominio y aplicación (umbral 90 %)
npm run test:coverage:capas # cobertura de src/adapters y src/ui, aparte y sin umbral (H-26)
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

## Paquetes de contenido HSK 1 a 6

```bash
npm run content:build
```

El script descarga las fuentes fijadas en `content/sources.json` (Make Me a Hanzi, CC-CEDICT, las listas HSK de 2010 de complete-hsk-vocabulary y las grabaciones de audio-cmn), verifica su SHA-256 y genera `public/content/hsk1/` a `public/content/hsk6/`. Si una palabra no coincide con CC-CEDICT o a un carácter le faltan trazos, no escribe nada y termina con error. Las tablas curadas están en `content/data/`.

- Los seis niveles se versionan en git y vienen integrados desde la instalación (ADR-0041, que revisa la descarga por nivel del ADR-0037). La PWA los precachea todos salvo el audio de HSK 4 a 6, que se guarda la primera vez que suena; el APK los incluye completos.
- **Contenido escrito con IA, pendiente de revisión humana** (ADR-0051): las definiciones de HSK 2 a 6, el significado de cada carácter y de cada radical, el origen de los caracteres, los títulos de las lecciones de HSK 5 y 6 y la lección de las palabras de HSK 4 a 6 que no siguen al libro. «Acerca de y licencias», el `LEEME.md` de cada paquete y la ficha de cada palabra lo dicen (N-05). La revisión de 2026-12-03 encontró, por ejemplo, 子 «hijo; semilla; huevo», 菜 «verdura; platillo; malo», 北 «norte; ser derrotado», 车 «carro; vehículo; tornear» y el origen de 墨 «Tiza hecha de tierra…»; esos cinco se corrigieron a mano en el sprint 8. Las correcciones se hacen a mano en `content/data/*.psv` y se regenera con `npm run content:build`.
- **Lecciones por tema** (ADR-0038): una por lección del *HSK Standard Course* (Jiang Liping, Beijing Language and Culture University Press, 2014 a 2016), sin partir. El reparto (`content/data/lecciones/hskN.psv`) y los títulos (`content/data/lecciones/titulos.psv`) son propios, CC BY-SA 4.0. Se guiaron por el libro y por el mazo de Anki [mandarin-hsk-standardcourse-anki](https://github.com/RoelTim/mandarin-hsk-standardcourse-anki) (commit 8dbe3f6), que solo se usaron como referencia y no se redistribuyen. No es un reparto oficial.
- **Radical, origen y significado en la ficha** (ADR-0039 y ADR-0048): `content/data/radicales.psv` da el significado en español de cada radical y `content/data/significados.psv` el de cada carácter solo; los dos son borradores escritos con IA a partir de CC-CEDICT (CC BY-SA 4.0). `content/data/origen.psv` traduce con IA las pistas de etimología de Make Me a Hanzi (LGPL-3.0 o posterior). Las tres tablas salen de `content/scripts/borrador-fichas.ts`, que no corre en `content:build`, y están pendientes de revisión.
- `public/content/niveles.json`, el índice de descarga del ADR-0037, se sigue generando pero ningún archivo de `src/` lo lee: queda reservado (H-28).
- **Audio** (ADR-0036): grabaciones de Yue Tan (Universidad de Caen, 2009, colección Shtooka), CC BY-SA 3.0 Estados Unidos, tomadas sin modificar de [audio-cmn](https://github.com/hugolpz/audio-cmn). `content/data/audio-cmn.psv` fija el SHA-256 de cada una y `content/data/audio-revision.psv` anota las que hay que escuchar. Si oyes una lectura equivocada, repórtala en un issue con la palabra.

## Estructura

```
src/
  domain/        Reglas puras: calificación, cola, sesión, repasos, respaldo, avances, búsqueda
  application/   Casos de uso y puertos (contenido, progreso, planificador, reloj)
  adapters/      FSRS (ts-fsrs), IndexedDB (idb) y contenido
  ui/            Pantallas, controlador de la sesión y Hanzi Writer (DOM nativo)
  i18n/es.ts     Todos los textos de la interfaz (RNF-10)
android/         Proyecto de Capacitor para el APK (generado con cap sync)
scripts/         Tokens de diseño, apoyo de las E2E y mediciones
design/          Guía de estilo, fuentes y archivos de Penpot
content/         Fuentes, tablas curadas y generador de los paquetes HSK 1 a 6
public/content/  Paquetes publicados (palabras, trazos, audio y licencias)
tests/           unit, integration, architecture, e2e y fakes
docs/adr/        Registros de decisiones de arquitectura
docs/bitacora.md Bitácora del proceso, historia por historia
```

Regla de dependencias (ADR-0003): el dominio no importa nada externo; la aplicación solo importa el dominio y sus puertos. `tests/architecture` lo comprueba en cada prueba.

## Decisiones de arquitectura

Ver [`docs/adr/`](docs/adr/README.md). Las principales: local primero (ADR-0001), arquitectura limpia (ADR-0003), repasos inmutables (ADR-0004), calificación derivada del trazo (ADR-0005), FSRS-6 (ADR-0010).

## Privacidad

Sin cuenta, sin analítica y sin servidor: el progreso se guarda solo en el dispositivo, y en el APK la copia automática de Android está desactivada. Ver la [política de privacidad](docs/privacidad.md).

## Licencias

- Código: AGPL-3.0-only (GNU Affero General Public License, solo la versión 3; ver `LICENSE`).
- Datos del paquete: Make Me a Hanzi (trazos bajo Arphic PL; diccionario bajo LGPL 3), CC-CEDICT (CC BY-SA 4.0), complete-hsk-vocabulary (MIT) y las grabaciones de audio-cmn (CC BY-SA 3.0 Estados Unidos). Las definiciones en español son traducción propia a partir de CC-CEDICT y se publican con CC BY-SA 4.0; las de HSK 2 a 6 son un borrador con IA (ADR-0051). Ver `public/content/hsk1/licencias/` (igual en cada nivel).

## Pendiente

La pronunciación ya usa las grabaciones de audio-cmn en la PWA y en el APK (ADR-0036), con la voz del sistema como alternativa (ADR-0029); 26 palabras de HSK 1 a 3 y 484 de HSK 4 a 6 no tienen grabación. Falta la revisión humana del contenido escrito con IA (ADR-0051), el sitio de descarga (HU-17), los diseños de tableta y escritorio (ADR-0040, reservada) y la medición en un teléfono de gama baja. Ver [`docs/pendientes.md`](docs/pendientes.md) y la bitácora.
