/**
 * Generador del CSS de los temas a partir de la exportación de Penpot (`design/penpot/tokens.json`).
 * Penpot es la fuente de verdad del diseño: el CSS no se edita a mano, se regenera con
 * `npm run design:tokens` y una prueba comprueba que el archivo publicado coincide.
 */
export interface PenpotToken {
  readonly name: string;
  readonly type: string;
  readonly value: unknown;
}
export interface PenpotExport {
  readonly temas: readonly { readonly name: string; readonly sets: readonly string[] }[];
  readonly conjuntos: readonly { readonly name: string; readonly tokens: readonly PenpotToken[] }[];
  readonly tipografias: readonly Record<string, string>[];
}

// Espec. RF-17 y Penpot: Calma es el tema por defecto. ADR-0028: tema y modo se eligen por separado en
// Ajustes, así que cada tema tiene su variante oscura (data-theme="<tema>-oscuro").
export const THEMES: readonly { readonly id: string; readonly name: string }[] = [
  { id: 'calma', name: 'Calma' },
  { id: 'calma-oscuro', name: 'Calma oscuro' },
  { id: 'pop', name: 'Pop' },
  { id: 'pop-oscuro', name: 'Pop oscuro' },
  { id: 'te', name: 'Té' },
  { id: 'te-oscuro', name: 'Té oscuro' },
];

// Las familias se sirven desde la app (RNF-05: sin CDN); el respaldo solo cubre el instante de carga.
const FALLBACKS: Record<string, string> = {
  'DM Serif Display': 'Georgia, serif',
  Archivo: 'system-ui, sans-serif',
  'Source Serif 4': 'Georgia, serif',
  'ZCOOL QingKe HuangYou': 'sans-serif',
  'Noto Serif SC': "'Noto Serif CJK SC', serif",
};

// Las tipografías de Penpot nombran una familia fija; en CSS apuntan a la variable del tema
// para que Té, que cambia la familia de títulos, las herede.
const FAMILY_VARS: Record<string, string> = {
  'DM Serif Display': '--mz-font-display',
  Archivo: '--mz-font-ui',
  'Source Serif 4': '--mz-font-serif',
};
const LABEL_TYPOS = new Set(['Etiqueta', 'Rótulo']);

interface Shadow {
  readonly offsetX: string;
  readonly offsetY: string;
  readonly blur: string;
  readonly spread: string;
  readonly color: string;
  readonly inset: boolean;
}

function cssName(token: string): string {
  return `--${token.replace(/\./g, '-')}`;
}

function cssValue(token: PenpotToken): string {
  const v = token.value;
  switch (token.type) {
    case 'borderRadius':
    case 'borderWidth':
    case 'sizing':
    case 'letterSpacing':
      return `${String(v)}px`;
    case 'rotation':
      return `${String(v)}deg`;
    case 'fontFamilies': {
      const family = (v as readonly string[])[0] ?? '';
      return `'${family}', ${FALLBACKS[family] ?? 'sans-serif'}`;
    }
    case 'shadow':
      return (v as readonly Shadow[])
        .map((s) => `${s.inset ? 'inset ' : ''}${s.offsetX}px ${s.offsetY}px ${s.blur}px ${s.spread}px ${s.color}`)
        .join(', ');
    default:
      return String(v);
  }
}

function setFor(source: PenpotExport, theme: string): readonly PenpotToken[] {
  const setName = source.temas.find((t) => t.name === theme)?.sets[0];
  const set = source.conjuntos.find((s) => s.name === setName);
  if (!set) throw new Error(`Penpot no tiene el tema «${theme}»`);
  return set.tokens;
}

function slug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function typographyRule(t: Record<string, string>): string {
  const name = t.name ?? '';
  const family = t.fontFamily ?? '';
  const familyVar = FAMILY_VARS[family];
  const isLabel = LABEL_TYPOS.has(name);
  const weight = isLabel ? 'var(--mz-weight-label)' : family === 'DM Serif Display' ? 'var(--mz-weight-display)' : t.fontWeight ?? '400';
  const lines = [
    `  font-family: ${familyVar ? `var(${familyVar})` : `'${family}'`};`,
    `  font-weight: ${weight};`,
    // RF-13: el tamaño de texto elegido en Ajustes escala todas las tipografías.
    `  font-size: calc(${t.fontSize ?? '16'}px * var(--mz-escala, 1));`,
    `  line-height: ${t.lineHeight ?? '1.2'};`,
  ];
  if (isLabel) {
    lines.push('  text-transform: var(--mz-case-label);', '  letter-spacing: var(--mz-tracking-label);');
  }
  return `/* ${name} */\n.mz-t-${slug(name)} {\n${lines.join('\n')}\n}`;
}

export function buildTokensCss(source: PenpotExport): string {
  const blocks = THEMES.map(({ id, name }) => {
    const selector = id === 'calma' ? ":root,\n:root[data-theme='calma']" : `:root[data-theme='${id}']`;
    const scheme = id.endsWith('-oscuro') ? 'dark' : 'light';
    const decls = setFor(source, name).map((t) => `  ${cssName(t.name)}: ${cssValue(t)};`);
    return `${selector} {\n  color-scheme: ${scheme};\n${decls.join('\n')}\n}`;
  });
  // ADR-0028: la muestra de cada tema en Ajustes y en la bienvenida (fondo, acento y marca, como Penpot).
  const muestras = THEMES.filter(({ id }) => !id.endsWith('-oscuro')).map(({ id, name }) => {
    const c = themeColors(source, name);
    return `.mz-muestra--${id} {\n  --mz-muestra-1: ${c.bg ?? ''};\n  --mz-muestra-2: ${c.accent ?? ''};\n  --mz-muestra-3: ${c.brand ?? ''};\n}`;
  });
  const typos = [...source.tipografias].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'es')).map(typographyRule);
  return [
    '/* Generado por scripts/design/build-tokens.ts desde design/penpot/tokens.json. No editar a mano. */',
    ...blocks,
    ...muestras,
    ...typos,
  ].join('\n\n') + '\n';
}

/**
 * H-24 de la revisión del 2026-12-03: Hanzi Writer necesita colores literales (ADR-0020). Si el CSS
 * del tema no ha cargado, el lienzo usa estos, del tema por defecto, en lugar de valores a mano.
 */
export function buildFallbackColorsTs(source: PenpotExport): string {
  const name = THEMES[0]?.name ?? 'Calma';
  const c = themeColors(source, name);
  const opacity = setFor(source, name).find((t) => t.name === 'mz.ghost-opacity');
  const req = (v: string | undefined, token: string): string => {
    if (v === undefined) throw new Error(`Penpot no tiene ${token} en el tema «${name}»`);
    return v;
  };
  return [
    '// Generado por scripts/design/build-tokens.ts desde design/penpot/tokens.json. No editar a mano.',
    `/** H-24: colores de respaldo del lienzo, del tema por defecto (${name}). */`,
    'export const COLORES_RESPALDO = {',
    `  ink: '${req(c.ink, 'mz.ink')}',`,
    `  ghost: '${req(c.ghost, 'mz.ghost')}',`,
    `  ghostOpacity: '${req(opacity === undefined ? undefined : String(opacity.value), 'mz.ghost-opacity')}',`,
    `  brand: '${req(c.brand, 'mz.brand')}',`,
    '} as const;',
    '',
  ].join('\n');
}

export function themeColors(source: PenpotExport, theme: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const t of setFor(source, theme)) {
    if (t.type === 'color') out[t.name.replace(/^mz\./, '')] = String(t.value);
  }
  return out;
}

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex);
  if (!m?.[1]) throw new Error(`Color no válido: ${hex}`);
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razón de contraste de WCAG 2.2 entre dos colores opacos. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
