import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFallbackColorsTs, buildTokensCss, contrastRatio, THEMES, themeColors, type PenpotExport } from '../../scripts/design/tokens';

// Diseño de Penpot como fuente de verdad: los temas (RF-17, ADR-0028) salen de la exportación de
// tokens, sin valores escritos a mano. RNF-04: contraste AA en cada tema.
const ROOT = join(import.meta.dirname, '..', '..');
const source = JSON.parse(readFileSync(join(ROOT, 'design', 'penpot', 'tokens.json'), 'utf8')) as PenpotExport;

describe('tokens de Penpot (RF-17)', () => {
  it('el CSS publicado es exactamente el que genera la exportación de Penpot', () => {
    expect(readFileSync(join(ROOT, 'src', 'ui', 'tema', 'tokens.css'), 'utf8')).toBe(buildTokensCss(source));
  });

  // H-24 de la revisión del 2026-12-03: los colores de respaldo del lienzo salen del mismo generador.
  it('los colores de respaldo del lienzo son los del tema por defecto y salen del generador', () => {
    expect(readFileSync(join(ROOT, 'src', 'ui', 'tema', 'colores-respaldo.ts'), 'utf8')).toBe(buildFallbackColorsTs(source));
    const calma = themeColors(source, 'Calma');
    const ts = buildFallbackColorsTs(source);
    expect(ts).toContain(`ink: '${calma.ink ?? ''}'`);
    expect(ts).toContain(`ghost: '${calma.ghost ?? ''}'`);
    expect(ts).toContain(`brand: '${calma.brand ?? ''}'`);
    expect(ts).toContain("ghostOpacity: '0.13'");
  });

  // ADR-0028: tema y modo por separado; Pop y Té también tienen su variante oscura (decisión del autor).
  it('genera los seis temas (tres temas en claro y oscuro), Calma por defecto, con todas las variables mz-*', () => {
    const css = buildTokensCss(source);
    expect(THEMES.map((t) => t.id)).toEqual(['calma', 'calma-oscuro', 'pop', 'pop-oscuro', 'te', 'te-oscuro']);
    expect(css).toContain(":root,\n:root[data-theme='calma'] {");
    for (const t of THEMES) {
      expect(css).toContain(`:root[data-theme='${t.id}']`);
    }
    expect(css).toMatch(/--mz-bg: #F2EDE3;/);
    expect(css).toMatch(/--mz-radius: 18px;/);
    expect(css).toMatch(/--mz-shadow-hard: 6px 6px 0px 0px #2A0E08;/);
    expect(css).toMatch(/--mz-font-display: 'DM Serif Display', /);
  });

  it('las tipografías usan la familia del tema y escalan con el tamaño de texto (RF-13)', () => {
    expect(buildTokensCss(source)).toMatch(/\.mz-t-pinyin-grande \{[^}]*font-family: var\(--mz-font-display\);[^}]*font-size: calc\(72px \* var\(--mz-escala, 1\)\);/);
  });
});

// RNF-04 y la guía de estilo: texto ≥ 4,5:1 y componentes de interfaz ≥ 3:1 (WCAG 2.2, 1.4.3 y 1.4.11).
describe.each(THEMES)('contraste del tema $name (RNF-04)', ({ name }) => {
  const c = themeColors(source, name);
  const text: [string, string][] = [
    ['text', 'bg'], ['text-muted', 'bg'], ['text-muted', 'surface'], ['text', 'surface'], ['text', 'canvas'],
    ['on-brand', 'brand'], ['cta-fg', 'cta-bg'], ['on-accent', 'accent'], ['on-accent-muted', 'accent'], ['text', 'error-bg'], ['drawer-fg', 'drawer-bg'], ['closing-fg', 'closing-bg'],
  ];
  // El aviso de Penpot («Aviso y banner») escribe el mensaje con mz.text; mz.error solo pinta el ícono y el borde.
  const ui: [string, string][] = [['control', 'bg'], ['ink', 'canvas'], ['success', 'bg'], ['accent-edge', 'bg'], ['error', 'error-bg']];

  it.each(text)('texto %s sobre %s ≥ 4,5:1', (fg, bg) => {
    expect(contrastRatio(c[fg] ?? '', c[bg] ?? '')).toBeGreaterThanOrEqual(4.5);
  });

  it.each(ui)('componente %s sobre %s ≥ 3:1', (fg, bg) => {
    expect(contrastRatio(c[fg] ?? '', c[bg] ?? '')).toBeGreaterThanOrEqual(3);
  });
});
