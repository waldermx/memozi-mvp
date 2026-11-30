/** Regenera `src/ui/tema/tokens.css` desde la exportación de Penpot: `npm run design:tokens`. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildTokensCss, type PenpotExport } from './tokens';

const ROOT = join(import.meta.dirname, '..', '..');
const source = JSON.parse(readFileSync(join(ROOT, 'design', 'penpot', 'tokens.json'), 'utf8')) as PenpotExport;
writeFileSync(join(ROOT, 'src', 'ui', 'tema', 'tokens.css'), buildTokensCss(source));
