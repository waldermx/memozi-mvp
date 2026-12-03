# Política de privacidad de MemoZi

**Vigente desde:** 2026-12-03 (sprint 7)
**Aplica a:** la aplicación web progresiva (PWA) y el APK de Android de MemoZi, en la versión de este repositorio.

MemoZi es una aplicación de software libre para aprender a escribir caracteres chinos. Funciona sin cuenta y sin servidor propio. Esta política dice qué datos maneja, dónde quedan y qué no hace. La cumple el código del repositorio (ADR-0001, ADR-0009 y ADR-0027), y las pruebas automáticas la vigilan.

## 1. Qué datos guarda
Solo los que hacen falta para que el estudio funcione:
- **Tu progreso:** cada repaso (qué palabra, cuándo, la calificación, los errores por carácter, las pistas y la duración), el estado de cada tarjeta, las etapas de las palabras nuevas y las palabras que agregaste a tu estudio.
- **Tus ajustes:** ritmo, niveles en práctica, tema, tamaño del texto, audio y movimiento reducido.
- **Datos del dispositivo:** un identificador aleatorio del dispositivo, que sirve para fusionar respaldos sin duplicar repasos, la fecha de tu último respaldo y la versión del planificador.

MemoZi **no pide** nombre, correo, edad, ubicación, contactos ni ningún otro dato personal. No tiene cuentas.

## 2. Dónde quedan
- Todo se guarda en el **almacenamiento local del navegador o de la app** (IndexedDB), en tu dispositivo. **Tu progreso no sale de tu dispositivo:** MemoZi no lo envía a ningún servidor.
- En el APK, la **copia de seguridad automática de Android está desactivada** (`android:allowBackup="false"`), y las reglas de extracción excluyen todos los datos de la copia en la nube y de la transferencia a otro teléfono (`android/app/src/main/res/xml/data_extraction_rules.xml`).
- Si exportas un **respaldo**, MemoZi genera un archivo y tú decides dónde guardarlo. Ese archivo contiene tu progreso y tus ajustes; trátalo como cualquier archivo personal.

## 3. Qué no hace
- **Sin analítica ni rastreo** (ADR-0009): no hay librerías de analítica, publicidad, informes de fallos ni servicios de terceros.
- **Sin peticiones a otros dominios:** la política de seguridad de contenido (ADR-0027) solo permite el propio origen, y una prueba de extremo a extremo falla si la app pide algo a otro dominio.
- **Sin cookies.** MemoZi no usa cookies. Solo lee una clave de `localStorage` que dejó el borrador de la app, para conservar el identificador del dispositivo de quien ya lo usaba.

## 4. Red y terceros que no controla MemoZi
- **La PWA** se descarga de un servidor web, como cualquier página. Ese servidor puede registrar datos técnicos de la petición (dirección IP, fecha y navegador) según su propia política. MemoZi no le envía tu progreso.
- **El APK** trae todo el contenido dentro y no necesita red para funcionar. Declara el permiso `INTERNET` porque lo incluye Capacitor por omisión, pero la app no hace peticiones fuera de su origen local.
- **La voz del sistema.** Si una palabra no tiene grabación, MemoZi usa la síntesis de voz de tu sistema (ADR-0029). Algunos motores de voz del sistema operativo pueden usar la red según su propia configuración; MemoZi solo les pasa la palabra que se va a pronunciar.

## 5. Tus decisiones
- **Borrar tus datos:** desde «Cuenta» puedes restablecer los ajustes; para borrar todo el progreso, borra los datos del sitio en el navegador o los datos de la app en Android. Sin respaldo, el borrado no se puede deshacer.
- **Llevar tus datos a otro dispositivo:** con «Exportar respaldo» e «Importar respaldo» (HU-12).

## 6. Menores de edad
MemoZi no recopila datos personales de nadie, así que tampoco de menores.

## 7. Cambios a esta política
Cualquier cambio se registra en este archivo, con su fecha, y en el CHANGELOG. Si una versión futura agrega sincronización con un servidor (ÉP-01, fuera del MVP), esta política se reescribirá antes de publicarla.

## 8. Contacto
Las dudas sobre privacidad se atienden en el repositorio del proyecto, abriendo un issue.
