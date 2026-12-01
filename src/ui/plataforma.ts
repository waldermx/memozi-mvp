/**
 * ADR-0033: dentro del APK los archivos ya están en el dispositivo, así que el service worker sobra.
 * Además, su caché podría servir la versión anterior después de actualizar el APK.
 */
export function registrarServiceWorker(_entorno: { readonly nativo: boolean; readonly sw: Pick<ServiceWorkerContainer, 'register'> | undefined }): void {
  // Esqueleto.
}
