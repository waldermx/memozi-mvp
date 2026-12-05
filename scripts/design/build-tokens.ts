/** Regenera `src/ui/tema/tokens.css` y `colores-respaldo.ts` desde la exportación de Penpot: `npm run design:tokens`. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildFallbackColorsTs, buildTokensCss, type PenpotExport } from './tokens';

const ROOT = join(import.meta.dirname, '..', '..');
const source = JSON.parse(readFileSync(join(ROOT, 'design', 'penpot', 'tokens.json'), 'utf8')) as PenpotExport;
writeFileSync(join(ROOT, 'src', 'ui', 'tema', 'tokens.css'), buildTokensCss(source));
// H-24: los colores de respaldo del lienzo, del mismo origen.
writeFileSync(join(ROOT, 'src', 'ui', 'tema', 'colores-respaldo.ts'), buildFallbackColorsTs(source));
