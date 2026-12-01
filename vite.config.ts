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
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2,txt}'],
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
