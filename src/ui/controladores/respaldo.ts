/* eslint-disable @typescript-eslint/no-unused-vars -- esqueleto del commit en rojo (proceso-spec-driven.md, paso 3) */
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
  throw new Error('Not implemented');
}
