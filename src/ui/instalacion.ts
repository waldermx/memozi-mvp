/**
 * Figura 2 y Wargo (2020, cap. 2): el aviso de instalación que Chromium ofrece una sola vez
 * (`beforeinstallprompt`). Se escucha desde el arranque, antes de cargar el contenido, porque el navegador
 * puede ofrecerlo enseguida; la app lo muestra al final del primer uso.
 */
interface AvisoInstalacion extends Event {
  prompt(): Promise<void>;
}

export interface Instalacion {
  disponible(): boolean;
  instalar(): void;
}

export function escucharInstalacion(ventana: Window = window): Instalacion {
  let aviso: AvisoInstalacion | null = null;
  ventana.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    aviso = evento as AvisoInstalacion;
  });
  // Tras instalar, el navegador ya no lo ofrece.
  ventana.addEventListener('appinstalled', () => { aviso = null; });
  return {
    disponible: () => aviso !== null,
    instalar: () => {
      const pendiente = aviso;
      aviso = null;
      void pendiente?.prompt();
    },
  };
}
