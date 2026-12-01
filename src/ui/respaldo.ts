/**
 * HU-12 y Tabla 7 (Exportar respaldo): «guardarlo o compartirlo» y «si no hay espacio, se informa
 * sin cerrar la aplicación». La PWA descarga el archivo. En el APK no hay descargas (ADR-0033):
 * se escribe en la caché de la app y se abre el menú de compartir de Android, desde donde se guarda
 * en Archivos o en la nube o se envía.
 */
export type ResultadoGuardado = 'guardado' | 'cancelado';
/** Resuelve «cancelado» si el usuario cierra el menú sin elegir; rechaza si no se pudo guardar. */
export type GuardarArchivo = (nombre: string, texto: string) => Promise<ResultadoGuardado>;

export function guardarEnNavegador(doc: Pick<Document, 'createElement'>, url: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'>): GuardarArchivo {
  return (nombre, texto) => {
    const enlace = url.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = doc.createElement('a');
    a.href = enlace;
    a.download = nombre;
    a.click();
    url.revokeObjectURL(enlace);
    return Promise.resolve('guardado');
  };
}

/** Lo que se usa de @capacitor/filesystem y @capacitor/share (los valores son los de sus enums). */
export interface ArchivosNativos {
  writeFile(o: { path: string; data: string; directory: 'CACHE'; encoding: 'utf8' }): Promise<{ uri: string }>;
}
export interface CompartirNativo {
  share(o: { title: string; files: string[]; dialogTitle: string }): Promise<unknown>;
}

/** @capacitor/share rechaza con este mensaje cuando se cierra el menú sin elegir una app. */
const CANCELADO = 'Share canceled';

export function guardarEnApk(fs: ArchivosNativos, compartir: CompartirNativo, dialogo: string): GuardarArchivo {
  return async (nombre, texto) => {
    const { uri } = await fs.writeFile({ path: nombre, data: texto, directory: 'CACHE', encoding: 'utf8' });
    try {
      await compartir.share({ title: nombre, files: [uri], dialogTitle: dialogo });
    } catch (error: unknown) {
      if (error instanceof Error && error.message === CANCELADO) {
        return 'cancelado';
      }
      throw error;
    }
    return 'guardado';
  };
}

/** Pedido n.º 34: plugin propio del APK con «Guardar como» de Android (SAF). Pendiente (prueba en rojo). */
export interface SelectorDeArchivo {
  guardarComo(o: { nombre: string; contenido: string; tipo: string }): Promise<{ guardado: boolean }>;
}

export function guardarConSelector(_selector: SelectorDeArchivo): GuardarArchivo {
  return () => Promise.reject(new Error('pendiente'));
}
