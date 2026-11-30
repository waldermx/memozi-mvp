import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// ADR-0020 y RNF-05: las fuentes se sirven desde la app (sin CDN) y van con su licencia OFL (RNF-09).
const ROOT = join(import.meta.dirname, '..', '..');
const TEMA = join(ROOT, 'src', 'ui', 'tema');
const spec = JSON.parse(readFileSync(join(ROOT, 'design', 'fuentes', 'fuentes.json'), 'utf8')) as {
  familias: { id: string; familia: string }[];
};
const css = existsSync(join(TEMA, 'fuentes.css')) ? readFileSync(join(TEMA, 'fuentes.css'), 'utf8') : '';
const tokens = readFileSync(join(TEMA, 'tokens.css'), 'utf8');

describe('fuentes autoalojadas (ADR-0020, RNF-05, RNF-09)', () => {
  it.each(spec.familias)('$familia tiene @font-face local, archivo recortado y licencia OFL', ({ id, familia }) => {
    expect(css).toContain(`font-family: '${familia}';`);
    expect(css).toContain(`url('./fuentes/${id}.woff2') format('woff2')`);
    const file = join(TEMA, 'fuentes', `${id}.woff2`);
    expect(existsSync(file)).toBe(true);
    // Recortadas a los glifos de MemoZi: ninguna supera 64 KB.
    expect(statSync(file).size).toBeLessThan(64 * 1024);
    expect(readFileSync(join(ROOT, 'public', 'licencias', 'fuentes', `${id}-OFL.txt`), 'utf8')).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/i);
  });

  it('el CSS de fuentes no pide nada fuera del origen', () => {
    expect(css).not.toMatch(/url\(\s*['"]?(https?:)?\/\//);
    expect(css).toContain('font-display: swap;');
  });

  it('toda familia que nombran los tokens de los cuatro temas tiene su @font-face', () => {
    const named = new Set([...tokens.matchAll(/--mz-font-[a-z]+: '([^']+)'/g)].map((m) => m[1]));
    for (const family of named) {
      expect(css, family).toContain(`font-family: '${family ?? ''}';`);
    }
  });
});
