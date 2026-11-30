// Pedido n.º 13 y ADR-0030: deja en dist/ una «versión nueva» del service worker para la E2E de
// actualización. Es el mismo sw.js con otra revisión de index.html en el manifiesto de precaché.
// Playwright no intercepta el script del service worker, así que la prueba registra esta copia.
import { readFileSync, writeFileSync } from 'node:fs';

const original = readFileSync('dist/sw.js', 'utf8');
const nueva = original.replace(/(url:"index\.html",revision:")[^"]+"/u, '$1e2e-version-nueva"');
if (nueva === original) {
  throw new Error('No se encontró la revisión de index.html en dist/sw.js');
}
writeFileSync('dist/sw-version-nueva.js', nueva);
