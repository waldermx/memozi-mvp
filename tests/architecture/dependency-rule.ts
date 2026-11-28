import { dirname, join, normalize } from 'node:path';

/**
 * Verificador de la regla de dependencias (ADR-0003). Lee los import de un archivo
 * y devuelve las violaciones. Capas: domain < application < (adapters, ui).
 *
 * - domain: solo puede importar archivos de src/domain.
 * - application: solo puede importar src/domain y src/application.
 * - Ningún archivo del núcleo importa paquetes externos (no empiezan con «.»).
 */

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g;

const CORE_LAYERS = ['src/domain', 'src/application'] as const;

function layerOf(file: string): (typeof CORE_LAYERS)[number] | null {
  const normal = normalize(file).replace(/\\/g, '/');
  return CORE_LAYERS.find((layer) => normal.startsWith(`${layer}/`)) ?? null;
}

function allowedLayers(layer: (typeof CORE_LAYERS)[number]): readonly string[] {
  return layer === 'src/domain' ? ['src/domain'] : ['src/domain', 'src/application'];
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
  const layer = layerOf(file);
  if (layer === null) {
    return [];
  }
  const allowed = allowedLayers(layer);
  const violations: string[] = [];
  for (const spec of importSpecifiers(source)) {
    if (!spec.startsWith('.')) {
      violations.push(`${file} importa el paquete externo «${spec}»`);
      continue;
    }
    const target = normalize(join(dirname(file), spec)).replace(/\\/g, '/');
    const ok = allowed.some((root) => target === root || target.startsWith(`${root}/`));
    if (!ok) {
      violations.push(`${file} importa «${spec}», fuera de su capa`);
    }
  }
  return violations;
}
