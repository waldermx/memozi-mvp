#!/usr/bin/env bash
# Genera todos los tamaños del logotipo definitivo de MemoZi (ADR-0054) a partir de memozi-logo.png.
# Es reproducible: se puede correr de nuevo cuando cambie el PNG fuente. Requiere ImageMagick (`magick`).
# Escribe en public/ y en android/app/src/main/res/. No toca design/logo, logo-v2, logo-v3 ni design/penpot.
set -euo pipefail

L="$(cd "$(dirname "$0")" && pwd)"
R="$L/../.."
SRC="$L/memozi-logo.png"
BG="#AC2F2B"        # fondo del logotipo (el mismo rojo de las esquinas del PNG)
RES="$R/android/app/src/main/res"
PUB="$R/public"

[ -f "$SRC" ] || { echo "Falta $SRC" >&2; exit 1; }
# El fondo del PNG debe ser exactamente BG: el logo se funde con el lienzo que se le pone detrás.
[ "$(magick "$SRC" -format '%[hex:p{2,2}]' info:)" = "AC2F2B" ] || { echo "El fondo del PNG ya no es $BG" >&2; exit 1; }

# Relación entre el punto del trazo más lejano del centro y el lado del PNG (706 / 1280 = 0,552, medida
# con un barrido de píxeles distintos del fondo). Sirve para saber cuánto se puede reducir el logo y que
# ninguna letra salga de una zona segura circular.
RADIO=0.552

redimensionar() { magick "$SRC" -filter Lanczos -resize "$2x$2" -strip -depth 8 -define png:compression-level=9 "$1"; }

# --- PWA: íconos «any» (el logo a sangre, ya trae su fondo) ---
redimensionar "$PUB/icono-192.png" 192
redimensionar "$PUB/icono-512.png" 512
redimensionar "$PUB/apple-touch-icon.png" 180        # iOS no admite transparencia: el fondo ya es rojo
redimensionar "$PUB/favicon-32.png" 32

# --- PWA: ícono «maskable». Zona segura = círculo de diámetro 80 % del lado (W3C). El logo se reduce
# hasta que su punto más lejano cae dentro de ese círculo (0,40 del lado).
MASK_LOGO=$(awk -v r="$RADIO" 'BEGIN { printf "%d", 512 * 0.40 / r }')   # lado del logo dentro de 512
magick -size 512x512 "xc:$BG" \( "$SRC" -filter Lanczos -resize "${MASK_LOGO}x${MASK_LOGO}" \) -gravity center -composite -strip -depth 8 -define png:compression-level=9 "$PUB/icono-maskable-512.png"

# --- icono.svg: favicon vectorial que incrusta el mapa de bits (el logo real no es vectorial) ---
PNG64="$(mktemp --suffix=.png)"
redimensionar "$PNG64" 128
{
  printf '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128" width="128" height="128">\n'
  printf '  <title>MemoZi</title>\n'
  printf '  <rect width="128" height="128" fill="%s"/>\n' "$BG"
  printf '  <image width="128" height="128" xlink:href="data:image/png;base64,%s"/>\n' "$(base64 -w0 "$PNG64")"
  printf '</svg>\n'
} > "$PUB/icono.svg"
rm -f "$PNG64"

# --- Logo dentro de la interfaz (Acerca de): WebP de 256 y 512 px ---
magick "$SRC" -filter Lanczos -resize 256x256 -strip -depth 8 -define png:compression-level=9 -define webp:method=6 -quality 88 "$PUB/logo-256.webp"
magick "$SRC" -filter Lanczos -resize 512x512 -strip -depth 8 -define png:compression-level=9 -define webp:method=6 -quality 88 "$PUB/logo-512.webp"

# --- Android: íconos de lanzador. Densidades: mdpi 1x ... xxxhdpi 4x; el lanzador mide 48 dp y el
# adaptable 108 dp. ---
for d in mdpi:1 hdpi:1.5 xhdpi:2 xxhdpi:3 xxxhdpi:4; do
  n=${d%%:*}; f=${d##*:}
  l=$(awk -v f="$f" 'BEGIN { printf "%d", 48 * f }')          # ic_launcher y ic_launcher_round
  a=$(awk -v f="$f" 'BEGIN { printf "%d", 108 * f }')         # ic_launcher_foreground
  # Primer plano del ícono adaptable: la máscara muestra un círculo de 72 dp y la zona segura es de 66 dp
  # de diámetro; el logo (su punto más lejano) se deja dentro de ese círculo de 66 dp.
  fg=$(awk -v a="$a" -v r="$RADIO" 'BEGIN { printf "%d", (33 / r) / 108 * a }')
  mkdir -p "$RES/mipmap-$n"
  magick -size "${a}x${a}" "xc:$BG" \( "$SRC" -filter Lanczos -resize "${fg}x${fg}" \) -gravity center -composite -strip -depth 8 -define png:compression-level=9 "$RES/mipmap-$n/ic_launcher_foreground.png"
  # Ícono heredado cuadrado: el logo a sangre.
  redimensionar "$RES/mipmap-$n/ic_launcher.png" "$l"
  # Ícono redondo: el logo al 88 % sobre el fondo y recortado en círculo, para que las esquinas no se corten.
  inner=$(awk -v l="$l" 'BEGIN { printf "%d", l * 0.88 }')
  magick -size "${l}x${l}" "xc:$BG" \( "$SRC" -filter Lanczos -resize "${inner}x${inner}" \) -gravity center -composite \
    \( -size "${l}x${l}" xc:black -fill white -draw "circle $((l/2)),$((l/2)) $((l/2)),0" \) \
    -alpha off -compose CopyOpacity -composite -strip -depth 8 -define png:compression-level=9 "$RES/mipmap-$n/ic_launcher_round.png"
done

# Fondo del ícono adaptable: color liso (la plantilla de Capacitor traía un vector con rejilla).
cat > "$RES/values/ic_launcher_background.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">$BG</color>
</resources>
XML
cat > "$RES/drawable/ic_launcher_background.xml" <<XML
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportHeight="108"
    android:viewportWidth="108">
    <path
        android:fillColor="$BG"
        android:pathData="M0,0h108v108h-108z" />
</vector>
XML

# --- Android: pantallas de arranque, el logo centrado sobre el fondo (la mitad del lado corto) ---
splash() {  # archivo ancho alto
  local lado=$(( ($2 < $3 ? $2 : $3) / 2 ))
  magick -size "$2x$3" "xc:$BG" \( "$SRC" -filter Lanczos -resize "${lado}x${lado}" \) -gravity center -composite -strip -depth 8 -define png:compression-level=9 "$1"
}
splash "$RES/drawable/splash.png" 480 320
for s in land-mdpi:480:320 land-hdpi:800:480 land-xhdpi:1280:720 land-xxhdpi:1600:960 land-xxxhdpi:1920:1280 \
         port-mdpi:320:480 port-hdpi:480:800 port-xhdpi:720:1280 port-xxhdpi:960:1600 port-xxxhdpi:1280:1920; do
  IFS=: read -r nombre w h <<<"$s"
  splash "$RES/drawable-$nombre/splash.png" "$w" "$h"
done

echo "Listo: íconos de public/ y recursos de Android regenerados desde $SRC."
