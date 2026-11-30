import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// RNF-11: «Política de seguridad de contenido sin terceros». La política va en index.html, así que
// rige igual en Netlify, en la PWA instalada y en el APK de Capacitor (ADR-0027).
const html = readFileSync(join(import.meta.dirname, '..', '..', 'index.html'), 'utf8');
const politica = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? '';
const directivas = new Map(
  politica
    .split(';')
    .map((d) => d.trim().split(/\s+/))
    .filter((partes) => partes[0] !== undefined && partes[0] !== '')
    .map(([nombre = '', ...valores]) => [nombre, valores]),
);

describe('política de seguridad de contenido (RNF-11, ADR-0027)', () => {
  it('index.html declara la política', () => {
    expect(politica).not.toBe('');
  });

  it('todo sale del propio origen: ninguna directiva nombra a un tercero', () => {
    expect(directivas.get('default-src')).toEqual(["'self'"]);
    for (const valores of directivas.values()) {
      expect(valores.every((v) => v.startsWith("'") || v === 'data:' || v === 'blob:')).toBe(true);
    }
  });

  it('los scripts no admiten código en línea ni eval', () => {
    expect(directivas.get('script-src')).toEqual(["'self'"]);
  });

  it('no se pueden incrustar objetos ni cambiar la base de las rutas', () => {
    expect(directivas.get('object-src')).toEqual(["'none'"]);
    expect(directivas.get('base-uri')).toEqual(["'self'"]);
  });
});
