import { exportBackup, importBackup, type ImportResult } from '../../application/backup-use-cases';
import type { Clock, ProgressRepository, Scheduler } from '../../application/ports';
import { backupReminderDue, type BackupError } from '../../domain/backup';
import { localDayKey } from '../../domain/calendar';
import { es } from '../../i18n/es';
import { format } from '../../i18n/format';
import type { Mensajes } from '../mensajes';
import type { AbrirArchivo, GuardarArchivo } from '../respaldo';
import type { OrigenImportar } from '../views';

/**
 * Respaldo desde la interfaz (H-13 y ADR-0052): exportar, elegir el archivo para importar y el aviso
 * de los 14 días (HU-12, Tabla 7, ADR-0016).
 */

/** ADR-0022: las confirmaciones se retiran solas a los 6 s. */
export const MENSAJE_MS = 6000;

/** ADR-0016: cada código de error del respaldo tiene su texto. */
export const ERRORES_RESPALDO: Readonly<Record<BackupError, string>> = {
  'formato-invalido': es.respaldo.errorFormato,
  'version-no-soportada': es.respaldo.errorVersion,
  'repaso-invalido': es.respaldo.errorRepaso,
};

export interface Respaldo {
  /** Tabla 7: «aviso tras 14 días sin respaldo». */
  pendiente(reviews: readonly { readonly atMs: number }[]): Promise<boolean>;
  /**
   * HU-12 y Tabla 7: la fecha del respaldo solo se anota si el archivo se guardó o se compartió;
   * si falta espacio se informa y la app sigue abierta. `volver` repinta la pantalla de origen.
   */
  exportar(volver: () => Promise<void>): Promise<void>;
  /** Pedido n.º 34: el campo de archivo en la PWA; el selector de Android en el APK. */
  origenImportar(alTexto: (texto: string) => Promise<void>): OrigenImportar;
  /** ADR-0016: valida y fusiona el archivo (caso de uso importBackup). */
  importar(texto: string): Promise<ImportResult>;
}

export function crearRespaldo(p: {
  readonly progress: ProgressRepository;
  readonly scheduler: Scheduler;
  readonly clock: Clock;
  readonly guardarArchivo: GuardarArchivo;
  readonly abrirArchivo: AbrirArchivo | null;
  readonly mensajes: Pick<Mensajes, 'mostrar'>;
}): Respaldo {
  // Tabla 14: el día del nombre del respaldo es el del reloj local.
  const dayKey = (ms: number): string => localDayKey(ms, (at) => p.clock.utcOffsetMinutes(at));
  return {
    pendiente: async (reviews) => {
      const lastBackupMs = Number((await p.progress.getMeta('lastBackupMs')) ?? '0');
      return backupReminderDue({ reviews, lastBackupMs, nowMs: p.clock.nowMs() });
    },
    exportar: async (volver) => {
      const ahora = p.clock.nowMs();
      const nombre = `memozi-respaldo-${dayKey(ahora)}.json`;
      let resultado: 'guardado' | 'cancelado';
      try {
        resultado = await p.guardarArchivo(nombre, await exportBackup({ progress: p.progress, nowMs: () => ahora }));
      } catch (error: unknown) {
        console.error(error);
        p.mensajes.mostrar(es.respaldo.errorExportar, { aviso: true });
        return;
      }
      if (resultado === 'cancelado') {
        return;
      }
      await p.progress.setMeta('lastBackupMs', String(ahora));
      await volver();
      p.mensajes.mostrar(format(es.respaldo.exportado, { archivo: nombre }), { duracionMs: MENSAJE_MS });
    },
    origenImportar: (alTexto) => {
      const abrir = p.abrirArchivo;
      if (abrir === null) {
        return { tipo: 'archivo', onArchivo: (archivo) => { void archivo.text().then(alTexto); } };
      }
      return {
        tipo: 'selector',
        onPulsar: () => {
          void abrir().then(
            (elegido) => (elegido === null ? undefined : alTexto(elegido.texto)),
            (error: unknown) => {
              console.error(error);
              p.mensajes.mostrar(es.respaldo.errorLeer, { aviso: true });
            },
          );
        },
      };
    },
    importar: (texto) => importBackup({ progress: p.progress, scheduler: p.scheduler }, texto),
  };
}
