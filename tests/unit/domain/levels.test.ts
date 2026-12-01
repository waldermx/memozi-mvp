import { describe, expect, it } from 'vitest';
import { BASE_LEVELS, DOWNLOADABLE_LEVELS, levelState, usableLevel } from '../../../src/domain/levels';

// ADR-0037: HSK 1 a 3 van en la precaché; HSK 4 a 6 se descargan por nivel en la PWA y vienen
// incluidos en el APK. Un nivel solo cuenta como descargado si la descarga terminó.
describe('estado de un nivel descargable (ADR-0037)', () => {
  it('separa los niveles de la precaché de los descargables', () => {
    expect(BASE_LEVELS).toEqual([1, 2, 3]);
    expect(DOWNLOADABLE_LEVELS).toEqual([4, 5, 6]);
  });

  it('en el APK el nivel viene incluido', () => {
    expect(levelState({ bundled: true, indexVersion: '1.2.0', downloadedVersion: null })).toBe('incluido');
  });

  it('sin marca de descarga completa, el nivel no está descargado (aunque haya archivos sueltos)', () => {
    expect(levelState({ bundled: false, indexVersion: '1.2.0', downloadedVersion: null })).toBe('no-descargado');
  });

  it('con la versión del índice está descargado; con otra, desactualizado', () => {
    expect(levelState({ bundled: false, indexVersion: '1.2.0', downloadedVersion: '1.2.0' })).toBe('descargado');
    expect(levelState({ bundled: false, indexVersion: '1.3.0', downloadedVersion: '1.2.0' })).toBe('desactualizado');
  });

  it('un nivel desactualizado se sigue usando hasta que se actualice', () => {
    expect(usableLevel('incluido')).toBe(true);
    expect(usableLevel('descargado')).toBe(true);
    expect(usableLevel('desactualizado')).toBe(true);
    expect(usableLevel('no-descargado')).toBe(false);
  });
});
