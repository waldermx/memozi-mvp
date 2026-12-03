import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { es } from '../../src/i18n/es';

// A7 de la revisión del 2026-12-03: la descripción decía «HSK 1» en index.html, en el manifiesto y
// en es.ts, aunque el paquete trae HSK 1 a 6 (ADR-0041). Los tres lugares dicen lo mismo.
const raiz = join(import.meta.dirname, '..', '..');
const html = readFileSync(join(raiz, 'index.html'), 'utf8');
const vite = readFileSync(join(raiz, 'vite.config.ts'), 'utf8');

describe('descripción de la aplicación', () => {
  it('nombra los seis niveles del paquete (ADR-0041)', () => {
    expect(es.app.descripcion).toContain('HSK 1 a 6');
  });

  it('index.html y el manifiesto usan la misma descripción y el mismo nombre que es.ts', () => {
    expect(/<meta name="description" content="([^"]+)"/.exec(html)?.[1]).toBe(es.app.descripcion);
    expect(/description: '([^']+)'/.exec(vite)?.[1]).toBe(es.app.descripcion);
    expect(/<title>([^<]+)<\/title>/.exec(html)?.[1]).toBe(es.app.nombre);
    expect(/\bname: '([^']+)'/.exec(vite)?.[1]).toBe(es.app.nombre);
  });
});
