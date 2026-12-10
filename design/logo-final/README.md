# Logotipo definitivo de MemoZi

Elegido por el autor el 2026-12-09 (ADR-0054, `docs/adr/0054-logotipo-definitivo.md`).

- `memozi-logo.png` (1280 × 1280) es la **fuente**; `memozi-logo.jpg` es una copia. El logotipo es un mapa de bits: no se vectoriza.
- Fondo `#AC2F2B` (rojo bermellón), «MEMO» en dos renglones en naranja con tramado de puntos y el carácter 记 (jì, «recordar») en crema `#EED8A9` con sombra roja oscura. El carácter está dibujado de modo que también se lee «Zi»: MemoZi suena «memo sí».
- `generar.sh` produce, a partir del PNG, los íconos de la PWA (`public/icono-192.png`, `icono-512.png`, `icono-maskable-512.png`, `apple-touch-icon.png`, `favicon-32.png`, `icono.svg`), el logo de la interfaz (`public/logo-256.webp` y `logo-512.webp`) y los recursos de Android (`mipmap-*`, `drawable*/splash.png`, fondo del ícono adaptable). Requiere ImageMagick (`magick`); se corre desde cualquier carpeta:

  ```bash
  design/logo-final/generar.sh
  ```

Los íconos maskable y adaptable reducen el logo para que su punto más lejano del centro quede dentro de la zona segura circular (80 % del lado en la PWA; 66 dp en Android). Si se cambia el PNG fuente, hay que volver a medir esa relación (constante `RADIO` del script).
