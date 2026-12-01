/**
 * ADR-0033: dentro del APK los archivos ya están en el dispositivo, así que el service worker sobra.
 * Además, su caché podría servir la versión anterior después de actualizar el APK. En la PWA se
 * registra igual que el script que generaba vite-plugin-pwa (ADR-0014 y ADR-0030).
 */
export function registrarServiceWorker(entorno: { readonly nativo: boolean; readonly sw: Pick<ServiceWorkerContainer, 'register'> | undefined }): void {
  if (entorno.nativo || entorno.sw === undefined) {
    return;
  }
  void entorno.sw.register('/sw.js', { scope: '/' });
}
