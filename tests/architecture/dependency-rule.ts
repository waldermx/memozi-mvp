import { dirname, join, normalize } from 'node:path';

/**
 * Verificador de la regla de dependencias (ADR-0003; Espec. §4.2, Figura 6). Lee los
 * import de un archivo y devuelve las violaciones.
 *
 * - src/domain: solo src/domain, sin paquetes externos.
 * - src/application: src/domain y src/application, sin paquetes externos.
 * - src/ui (adaptador de entrada, incluido el lienzo con Hanzi Writer): núcleo, textos y
 *   paquetes de interfaz; nunca un adaptador de salida.
 * - src/adapters (adaptadores de salida): núcleo y paquetes externos; nunca la interfaz.
 * - src/main.ts es la raíz de composición y queda fuera de la regla.
 */

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g;

interface LayerRule {
  readonly root: string;
  readonly allowed: readonly string[];
  readonly externalPackages: boolean;
}

const CORE = ['src/domain', 'src/application'];

const RULES: readonly LayerRule[] = [
  { root: 'src/domain', allowed: ['src/domain'], externalPackages: false },
  { root: 'src/application', allowed: CORE, externalPackages: false },
  { root: 'src/ui', allowed: [...CORE, 'src/ui', 'src/i18n'], externalPackages: true },
  { root: 'src/adapters', allowed: [...CORE, 'src/adapters'], externalPackages: true },
  { root: 'src/i18n', allowed: ['src/i18n'], externalPackages: false },
];

function toPosix(path: string): string {
  return normalize(path).replace(/\\/g, '/');
}

function ruleOf(file: string): LayerRule | null {
  const normal = toPosix(file);
  return RULES.find((rule) => normal.startsWith(`${rule.root}/`)) ?? null;
}

export function importSpecifiers(source: string): string[] {
  const out: string[] = [];
  for (const match of source.matchAll(IMPORT_RE)) {
    const spec = match[1] ?? match[2];
    if (spec !== undefined) {
      out.push(spec);
    }
  }
  return out;
}

export function findViolations(file: string, source: string): string[] {
  const rule = ruleOf(file);
  if (rule === null) {
    return [];
  }
  const violations: string[] = [];
  for (const spec of importSpecifiers(source)) {
    if (!spec.startsWith('.')) {
      if (!rule.externalPackages) {
        violations.push(`${file} importa el paquete externo «${spec}»`);
      }
      continue;
    }
    const target = toPosix(join(dirname(file), spec));
    const ok = rule.allowed.some((root) => target === root || target.startsWith(`${root}/`));
    if (!ok) {
      violations.push(`${file} importa «${spec}», fuera de su capa`);
    }
  }
  return violations;
}
