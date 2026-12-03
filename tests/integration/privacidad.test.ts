import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// HU-17 y ADR-0009 (H-14 de la revisión del 2026-12-03): el progreso no sale del dispositivo, ni
// siquiera por la copia automática de Android a la nube o a otro teléfono, y hay una política de
// privacidad de la app enlazada desde el README.
const leer = (ruta: string): string => readFileSync(ruta, 'utf8');
const DOMINIOS = ['root', 'file', 'database', 'sharedpref', 'external'];

describe('privacidad del APK (H-14)', () => {
  const manifiesto = leer('android/app/src/main/AndroidManifest.xml');

  it('desactiva la copia de seguridad automática de Android', () => {
    expect(manifiesto).toContain('android:allowBackup="false"');
    expect(manifiesto).not.toContain('android:allowBackup="true"');
  });

  it('excluye todos los datos de la copia en la nube y de la transferencia entre dispositivos (Android 12+)', () => {
    expect(manifiesto).toContain('android:dataExtractionRules="@xml/data_extraction_rules"');
    const reglas = leer('android/app/src/main/res/xml/data_extraction_rules.xml');
    for (const seccion of ['cloud-backup', 'device-transfer']) {
      const bloque = new RegExp(`<${seccion}>([\\s\\S]*?)</${seccion}>`).exec(reglas)?.[1] ?? '';
      for (const dominio of DOMINIOS) {
        expect(bloque, `${seccion} sin excluir ${dominio}`).toContain(`<exclude domain="${dominio}" path="." />`);
      }
    }
  });
});

describe('política de privacidad de la app (HU-17)', () => {
  it('existe y el README la enlaza', () => {
    expect(existsSync('docs/privacidad.md')).toBe(true);
    expect(leer('README.md')).toContain('(docs/privacidad.md)');
  });
});
