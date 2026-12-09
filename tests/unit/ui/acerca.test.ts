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

  // ADR-0054: el logotipo definitivo se muestra con su nombre accesible y se explica cómo se lee.
  it('muestra el logotipo con el texto alternativo «MemoZi» y explica su lectura', () => {
    const img = vista.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('MemoZi');
    expect(img?.getAttribute('src')).toBe('/logo-256.webp');
    expect(img?.getAttribute('srcset')).toContain('/logo-512.webp 512w');
    const explicacion = vista.querySelector('figcaption')?.textContent ?? '';
    expect(explicacion).toContain('MEMO en dos líneas');
    expect(explicacion).toContain('记');
    expect(explicacion).toContain('«recordar»');
    expect(explicacion).toContain('«Zi»');
    expect(explicacion).toContain('«memo sí»');
  });

  it('nombra la licencia del código como AGPL-3.0-only', () => {
    expect(vista.textContent).toContain('AGPL-3.0-only');
  });

  // ADR-0051 (decisión del cierre del sprint 7): el contenido escrito con IA se muestra y se dice que
  // falta su revisión humana; no se esconde.
  it('dice qué contenido se escribió con IA y que falta su revisión humana', () => {
    const ia = [...vista.querySelectorAll('.mz-tarjeta')].find((n) => n.querySelector('h2')?.textContent === 'Contenido escrito con IA');
    expect(ia?.textContent).toContain('pendiente de revisión humana');
    expect(ia?.textContent).toContain('HSK 2 a 6');
    // Las cabeceras de content/data/lecciones/: los títulos de HSK 5 y 6 y el reparto por tema de HSK 4 a 6.
    expect(ia?.textContent).toContain('títulos de las lecciones de HSK 5 y 6');
  });

  it('lista el significado de los caracteres entre los datos (ADR-0048)', () => {
    expect(vista.textContent).toContain('Significado de los caracteres');
  });

  // RNF-09: las dependencias que viajan en la app (npm run licencias --production) conservan su aviso.
  it('nombra todas las dependencias que van en la app con su licencia', () => {
    for (const nombre of ['Hanzi Writer', 'ts-fsrs', 'srs-kit', 'idb', 'tslib', 'Capacitor', 'Workbox']) {
      expect(vista.textContent).toContain(nombre);
    }
    expect(vista.textContent).toContain('BSD-3-Clause');
    expect(vista.textContent).toContain('0BSD');
  });
});
