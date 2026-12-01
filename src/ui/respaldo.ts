/** HU-12 y Tabla 7: guardar el archivo del respaldo. Pendiente (prueba en rojo). */
export type ResultadoGuardado = 'guardado' | 'cancelado';
export type GuardarArchivo = (nombre: string, texto: string) => Promise<ResultadoGuardado>;

export function guardarEnNavegador(_doc: Document, _url: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'>): GuardarArchivo {
  return () => Promise.reject(new Error('pendiente'));
}

export function guardarEnApk(
  _fs: { writeFile: (o: { path: string; data: string; directory: string; encoding: string }) => Promise<{ uri: string }> },
  _share: { share: (o: { title: string; files: string[]; dialogTitle: string }) => Promise<unknown> },
  _dialogo: string,
): GuardarArchivo {
  return () => Promise.reject(new Error('pendiente'));
}
