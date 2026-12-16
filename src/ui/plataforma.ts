/**
 * ADR-0033: dentro del APK los archivos ya están en el dispositivo, así que el service worker sobra.
 * Además, su caché podría servir la versión anterior después de actualizar el APK. En la PWA se
 * registra igual que el script que generaba vite-plugin-pwa (ADR-0014 y ADR-0030).
 */
export function registrarServiceWorker(entorno: { readonly nativo: boolean; readonly sw: Pick<ServiceWorkerContainer, 'register'> | undefined }): void {
  if (entorno.nativo || entorno.sw === undefined) {
    return;
  }
  // La base de Vite manda: publicada en un subdirectorio (por ejemplo /app/) el service worker
  // vive ahí y su alcance no puede salirse de esa ruta.
  const base = import.meta.env.BASE_URL;
  void entorno.sw.register(`${base}sw.js`, { scope: base });
}
