import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { politicaDeDesarrollo } from '../../scripts/vite/csp-desarrollo';

// ADR-0027, revisión: en desarrollo Vite inyecta el CSS como <style> en línea (HMR), que
// style-src 'self' bloquea. Solo `vite serve` relaja style-src; la compilación queda estricta.
const html = readFileSync(join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');

describe('política de seguridad en desarrollo (ADR-0027)', () => {
  it('en desarrollo admite estilos en línea y nada más cambia', () => {
    const dev = politicaDeDesarrollo(html);
    expect(dev).toContain("style-src 'self' 'unsafe-inline';");
    expect(dev.replace(" 'unsafe-inline'", '')).toBe(html);
  });

  it('los scripts siguen sin código en línea, también en desarrollo', () => {
    expect(politicaDeDesarrollo(html)).toContain("script-src 'self';");
  });
});
