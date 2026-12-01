import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { cspDeDesarrollo } from './scripts/vite/csp-desarrollo';

/**
 * PWA local primero (RF-07, HU-06): el service worker precachea la aplicación y el
 * paquete de contenido completo, de modo que el recorrido funciona en modo avión.
 * No se usa ningún servicio de terceros (RNF-05).
 */
export default defineConfig({
  build: { target: 'es2022', sourcemap: true },
  plugins: [
    // ADR-0027: solo en `vite serve`; la compilación conserva la política estricta.
    cspDeDesarrollo(),
    VitePWA({
      registerType: 'autoUpdate',
      // ADR-0033: el registro lo hace src/main.ts, que lo omite dentro del APK.
      injectRegister: false,
      includeAssets: ['icono.svg'],
      manifest: {
        name: 'MemoZi',
        short_name: 'MemoZi',
        description: 'Escritura de caracteres chinos HSK 1 con repetición espaciada. Funciona sin conexión.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F2EDE3',
        theme_color: '#F2EDE3',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icono.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // ADR-0036, regla 7: las grabaciones de HSK 1 a 3 (mp3) van en la precaché.
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2,txt,mp3}'],
        // ADR-0037: HSK 4 a 6 no van en la precaché; se descargan por nivel desde Ajustes.
        globIgnores: ['**/content/hsk4/**', '**/content/hsk5/**', '**/content/hsk6/**'],
        // ADR-0037: cada nivel descargado se sirve desde su caché (src/adapters/content/cache-levels.ts),
        // con peticiones por rango para el audio. El manifiesto siempre va a la red: así «Actualizar» ve
        // la versión nueva aunque la anterior esté guardada.
        runtimeCaching: [4, 5, 6].map((nivel) => ({
          urlPattern: new RegExp(`/content/hsk${String(nivel)}/(?!manifiesto\\.json$)`),
          handler: 'CacheFirst' as const,
          options: { cacheName: `memozi-hsk${String(nivel)}`, rangeRequests: true },
        })),
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        // ADR-0030: la versión nueva toma el control sin recargar la página. Sin el registro inyectado
        // (ADR-0033), vite-plugin-pwa deja de poner clientsClaim, así que se declaran los dos.
        skipWaiting: true,
        clientsClaim: true,
      },
    }),
  ],
});
