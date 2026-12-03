// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { acercaView } from '../../../src/ui/views';

// HU-17 (H-14 de la revisión del 2026-12-03): «Acerca de» resume la política de privacidad y dice
// dónde leerla completa. H-05: la licencia del código se nombra sin ambigüedad.
describe('Acerca de y licencias', () => {
  const vista = acercaView({ onVolver: () => undefined });

  it('resume la política de privacidad y remite a docs/privacidad.md', () => {
    const privacidad = [...vista.querySelectorAll('.mz-tarjeta')].find((n) => n.querySelector('h2')?.textContent === 'Privacidad');
    expect(privacidad?.textContent).toContain('no sale de tu dispositivo');
    expect(privacidad?.textContent).toContain('docs/privacidad.md');
  });

  it('nombra la licencia del código como AGPL-3.0-only', () => {
    expect(vista.textContent).toContain('AGPL-3.0-only');
  });
});
