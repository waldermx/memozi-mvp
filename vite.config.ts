import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { cspDeDesarrollo } from './scripts/vite/csp-desarrollo';

/**
 * PWA local primero (RF-07, HU-06): el service worker precachea la aplicación y el
 * paquete de contenido completo, de modo que el recorrido funciona en modo avión.
 * No se usa ningún servicio de terceros (RNF-05).
 */
/**
 * Ruta base de la compilación. Por defecto «/» (la app y el APK tal cual); al publicar la PWA
 * dentro de un subdirectorio del sitio (por ejemplo, /app/) se compila con VITE_BASE=/app/.
 * El manifiesto y el fallback del service worker siguen la misma base, para que la instalación
 * desde la demo no apunte a la raíz del dominio.
 */
const base = (() => {
  const valor = process.env['VITE_BASE'] ?? '/';
  return valor.endsWith('/') ? valor : `${valor}/`;
})();

export default defineConfig({
  base,
  build: { target: 'es2022', sourcemap: true },
  plugins: [
    // ADR-0027: solo en `vite serve`; la compilación conserva la política estricta.
    cspDeDesarrollo(),
    VitePWA({
      registerType: 'autoUpdate',
      // ADR-0033: el registro lo hace src/main.ts, que lo omite dentro del APK.
      injectRegister: false,
      includeAssets: ['icono.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'MemoZi',
        short_name: 'MemoZi',
        description: 'Escritura de caracteres chinos HSK 1 a 6 con repetición espaciada. Funciona sin conexión.',
        lang: 'es',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        // ADR-0054: el fondo de arranque es el rojo del logotipo, para que la pantalla de inicio de
        // Android y el ícono se fundan sin borde; la barra del sistema (theme_color) sigue en el crema
        // de la interfaz, porque la app es clara u oscura según el tema y un rojo fijo chocaría con ambos.
        background_color: '#AC2F2B',
        theme_color: '#F2EDE3',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icono.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // ADR-0036, regla 7: las grabaciones de HSK 1 a 3 (mp3) van en la precaché.
        globPatterns: ['**/*.{js,css,html,svg,png,webp,json,woff2,txt,mp3}'],
        // ADR-0041, regla 2: los seis niveles van en la precaché salvo el audio de HSK 4 a 6.
        globIgnores: ['**/content/hsk4/audio/**', '**/content/hsk5/audio/**', '**/content/hsk6/audio/**'],
        // El audio de HSK 4 a 6 se guarda la primera vez que suena; la app lo trae completo antes de
        // reproducirlo (src/ui/audio.ts), y luego `<audio>` lo pide por rangos a esta caché.
        runtimeCaching: [
          {
            urlPattern: /\/content\/hsk[456]\/audio\//,
            handler: 'CacheFirst' as const,
            options: { cacheName: 'memozi-audio', rangeRequests: true, cacheableResponse: { statuses: [200] } },
          },
        ],
        // ADR-0041: content/hsk6/caracteres.json pesa 5,6 MB; el tope por archivo se sube a 8 MB.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        navigateFallback: `${base}index.html`,
        // ADR-0030: la versión nueva toma el control sin recargar la página. Sin el registro inyectado
        // (ADR-0033), vite-plugin-pwa deja de poner clientsClaim, así que se declaran los dos.
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
});
