/**
 * HU-12 y Tabla 7 (Exportar respaldo): «guardarlo o compartirlo» y «si no hay espacio, se informa
 * sin cerrar la aplicación». La PWA descarga el archivo; el APK lo guarda con «Guardar como».
 */
export type ResultadoGuardado = 'guardado' | 'cancelado';
/** Resuelve «cancelado» si el usuario cierra el selector sin guardar; rechaza si no se pudo guardar. */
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

/**
 * Pedido n.º 34 (decisión del autor): en el APK no hay descargas (ADR-0033). El plugin propio
 * `GuardarArchivo` abre «Guardar como» de Android (SAF): el usuario elige carpeta y nombre, y el
 * respaldo queda donde el selector de «Importar» lo encuentra.
 */
export interface SelectorDeArchivo {
  guardarComo(o: { nombre: string; contenido: string; tipo: string }): Promise<{ guardado: boolean }>;
  abrir(): Promise<{ abierto: boolean; nombre?: string; contenido?: string }>;
}

/** Pedido n.º 34: el archivo elegido para importar, o null si se cerró el selector. */
export type AbrirArchivo = () => Promise<{ nombre: string; texto: string } | null>;

/** Pendiente (prueba en rojo). */
export function abrirConSelector(_selector: Pick<SelectorDeArchivo, 'abrir'>): AbrirArchivo {
  return () => Promise.reject(new Error('pendiente'));
}

export function guardarConSelector(selector: Pick<SelectorDeArchivo, 'guardarComo'>): GuardarArchivo {
  return async (nombre, texto) => {
    const { guardado } = await selector.guardarComo({ nombre, contenido: texto, tipo: 'application/json' });
    return guardado ? 'guardado' : 'cancelado';
  };
}
