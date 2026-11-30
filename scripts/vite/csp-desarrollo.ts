import type { Plugin } from 'vite';

/**
 * ADR-0027, revisión: en desarrollo Vite inyecta el CSS como `<style>` en línea para recargarlo en
 * caliente, y `style-src 'self'` lo bloquea (la app se ve sin estilos). Solo con `vite serve` se
 * admiten los estilos en línea; la compilación de producción conserva la política estricta.
 * Los scripts siguen sin código en línea en los dos casos.
 */
export function politicaDeDesarrollo(html: string): string {
  return html.replace("style-src 'self';", "style-src 'self' 'unsafe-inline';");
}

export function cspDeDesarrollo(): Plugin {
  return {
    name: 'memozi:csp-de-desarrollo',
    apply: 'serve',
    transformIndexHtml: (html) => politicaDeDesarrollo(html),
  };
}
