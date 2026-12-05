// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { es } from '../../../src/i18n/es';
import { cuentaView } from '../../../src/ui/views';

// ADR-0053 (decisión del autor, 2026-12-05): el plan de pago es trabajo futuro, condicionado a que la
// adopción costee el desarrollo y el alojamiento. La Cuenta no anuncia un plan que no existe.
describe('Cuenta sin anuncio de plan', () => {
  const vista = cuentaView({ avisoRespaldo: false, onExportar: () => undefined, importar: { tipo: 'archivo', onArchivo: () => undefined }, onAjustes: () => undefined, onAcerca: () => undefined });

  it('no muestra «Plan», «Gratis» ni «Pro · próximamente»', () => {
    expect(vista.querySelector('.mz-plan')).toBeNull();
    const rotulos = [...vista.querySelectorAll('h2')].map((n) => n.textContent);
    expect(rotulos).not.toContain('Plan');
    expect(vista.textContent).not.toContain('Gratis');
    expect(vista.textContent).not.toContain('próximamente');
  });

  it('el archivo de traducción ya no trae los textos del plan', () => {
    expect(Object.keys(es.cuenta)).not.toContain('plan');
    expect(Object.keys(es.cuenta)).not.toContain('gratis');
    expect(Object.keys(es.cuenta)).not.toContain('pro');
  });

  it('conserva el perfil, el respaldo, los ajustes y «Acerca de», en ese orden', () => {
    const textos = [...vista.children].map((n) => n.textContent);
    const orden = [es.cuenta.titulo, es.cuenta.perfil, es.cuenta.respaldo, es.cuenta.ajustes, es.cuenta.acerca];
    expect(textos).toHaveLength(orden.length);
    orden.forEach((texto, i) => { expect(textos[i]).toContain(texto); });
  });
});
