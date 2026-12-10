import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// ADR-0054: el logotipo definitivo (elegido por el autor el 2026-12-09) está en todos los lugares donde la
// app muestra su marca: íconos de la PWA, manifiesto, favicon, íconos y pantallas de arranque de Android.
const raiz = join(import.meta.dirname, '..', '..');
const leer = (...ruta: string[]): string => readFileSync(join(raiz, ...ruta), 'utf8');
const FONDO = '#AC2F2B';

/** Ancho y alto de un PNG, leídos de su cabecera IHDR. */
function dimensiones(...ruta: string[]): { ancho: number; alto: number } {
  const b = readFileSync(join(raiz, ...ruta));
  expect(b.subarray(1, 4).toString('latin1')).toBe('PNG');
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20) };
}

describe('logotipo: PWA', () => {
  const vite = leer('vite.config.ts');

  it('los íconos tienen el tamaño que declara el manifiesto', () => {
    expect(dimensiones('public', 'icono-192.png')).toEqual({ ancho: 192, alto: 192 });
    expect(dimensiones('public', 'icono-512.png')).toEqual({ ancho: 512, alto: 512 });
    expect(dimensiones('public', 'icono-maskable-512.png')).toEqual({ ancho: 512, alto: 512 });
    expect(dimensiones('public', 'apple-touch-icon.png')).toEqual({ ancho: 180, alto: 180 });
    expect(dimensiones('public', 'favicon-32.png')).toEqual({ ancho: 32, alto: 32 });
  });

  it('el manifiesto declara los íconos «any» y el «maskable»', () => {
    expect(vite).toContain("src: 'icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any'");
    expect(vite).toContain("src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'");
    expect(vite).toContain("src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'");
  });

  it('el fondo de arranque es el rojo del logotipo', () => {
    expect(vite).toContain(`background_color: '${FONDO}'`);
  });

  it('icono.svg incrusta el mapa de bits del logotipo y no vuelve al carácter suelto', () => {
    const svg = leer('public', 'icono.svg');
    expect(svg).toContain('data:image/png;base64,');
    expect(svg).toContain(FONDO);
    expect(svg).not.toContain('<text');
  });

  it('index.html enlaza el favicon, el ícono de iOS y el color de la barra', () => {
    const html = leer('index.html');
    expect(html).toContain('href="/icono.svg"');
    expect(html).toContain('href="/favicon-32.png"');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
    expect(html).toContain('<meta name="theme-color" content="#F2EDE3" />');
  });

  it('el logotipo de la interfaz existe en 256 y 512 px', () => {
    expect(existsSync(join(raiz, 'public', 'logo-256.webp'))).toBe(true);
    expect(existsSync(join(raiz, 'public', 'logo-512.webp'))).toBe(true);
  });
});

describe('logotipo: Android', () => {
  const res = join('android', 'app', 'src', 'main', 'res');
  const densidades: readonly [string, number][] = [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]];

  it('los íconos del lanzador tienen el tamaño de su densidad', () => {
    for (const [d, f] of densidades) {
      expect(dimensiones(res, `mipmap-${d}`, 'ic_launcher.png')).toEqual({ ancho: 48 * f, alto: 48 * f });
      expect(dimensiones(res, `mipmap-${d}`, 'ic_launcher_round.png')).toEqual({ ancho: 48 * f, alto: 48 * f });
      expect(dimensiones(res, `mipmap-${d}`, 'ic_launcher_foreground.png')).toEqual({ ancho: 108 * f, alto: 108 * f });
    }
  });

  it('el fondo del ícono adaptable es el rojo del logotipo', () => {
    expect(leer(res, 'values', 'ic_launcher_background.xml')).toContain(`>${FONDO}<`);
    expect(leer(res, 'drawable', 'ic_launcher_background.xml')).toContain(`fillColor="${FONDO}"`);
  });

  it('hay pantalla de arranque en cada orientación y densidad', () => {
    for (const orientacion of ['land', 'port']) {
      for (const [d] of densidades) {
        const { ancho, alto } = dimensiones(res, `drawable-${orientacion}-${d}`, 'splash.png');
        expect(orientacion === 'land' ? ancho > alto : alto > ancho).toBe(true);
      }
    }
    expect(existsSync(join(raiz, res, 'drawable', 'splash.png'))).toBe(true);
  });
});

describe('logotipo: fuente reproducible', () => {
  it('el PNG fuente mide 1280 × 1280 y el script que genera los tamaños está en el repositorio', () => {
    expect(dimensiones('design', 'logo-final', 'memozi-logo.png')).toEqual({ ancho: 1280, alto: 1280 });
    expect(existsSync(join(raiz, 'design', 'logo-final', 'generar.sh'))).toBe(true);
  });
});
